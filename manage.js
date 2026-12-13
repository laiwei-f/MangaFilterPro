'use strict';
const groupOptions = () => state.groups.map(g=>option(g.id,g.name)).join('');
function formDialog(title, fields, submit, label='保存', danger=false) {
  modal(title,`<form>${fields}<div class="row footer">${button('close','取消','','plain push')}<button class="${danger?'red':'primary'}" type="submit">${label}</button></div></form>`);
  const form = dialog.querySelector('form');
  form.querySelectorAll('[data-action]').forEach(b=>b.type='button');
  form.onsubmit = async e => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled=true;
    try {
      if (await submit(new FormData(form)) === false) return;
      save(); dialog.close(); render();
    } catch { toast('操作失败，请检查本地存储空间'); }
    finally { btn.disabled=false; }
  };
}
function groupForm(rename) {
  const group=state.groups.find(g=>g.id===state.group);
  formDialog(rename?'重命名画廊库':'新建画廊库',`<label>画廊库名称<input required autofocus maxlength="32" name="name" value="${rename?esc(group.name):''}"></label>`,data=>{
    const name=data.get('name').trim();
    if (!name || state.groups.some(g=>g.name===name && (!rename || g!==group))) {toast('请输入不重复的画廊库名称');return false;}
    if (rename) group.name=name;
    else {
      const id=crypto.randomUUID();
      state.groups.push({id,name}); switchGroup(id);
    }
  });
}
function editBook(id) {
  const b=byId(id);
  formDialog('漫画信息',`<div class="row bookInfo"><img src="${b.cover}" alt=""><div><b>${esc(b.title)}</b><p>${esc(b.edition||b.format)} · ${b.count} 页 · ${statusNames[statusOf(b)]}</p>
    ${button('start','从头阅读',id)} ${b.marks.length?button('marks',`书签 (${b.marks.length})`,id):''}</div></div>
    <label>标题<input name="title" required maxlength="180" value="${esc(b.title)}"></label>
    <div class="pair"><label>作者<input name="author" maxlength="100" value="${esc(b.author)}"></label><label>评分（0–5）<input type="number" name="rating" min="0" max="5" step="0.01" value="${b.rating}"></label></div>
    <div class="pair"><label>画廊库<select name="group">${groupOptions()}</select></label><label>语言<select name="language">${['中文','日文','英文','韩文','其他'].map(t=>option(t,t)).join('')}</select></label></div>
    <label>阅读状态<select name="status">${statusNames.slice(1).map((s,i)=>option(i+1,s)).join('')}</select></label>
    <fieldset><legend>标签</legend>${state.tags.map(t=>`<label><input type="checkbox" name="tags" value="${esc(t)}" ${b.tags.includes(t)?'checked':''}>${esc(t)}</label>`).join('')}</fieldset>
    ${button('removeOne','移出画廊',id,'plain red')}`,data=>{
      const status=+data.get('status');
      if(status!==statusOf(b)) changeStatus(b,status);
      Object.assign(b,{title:data.get('title').trim()||b.title,author:data.get('author').trim()||'本地画师',rating:+data.get('rating'),group:data.get('group'),language:data.get('language'),tags:data.getAll('tags')});
      return saveBook(b);
    });
  for (const key of ['group','language','status']) $(`[name=${key}]`).value=key==='status'?statusOf(b):b[key];
}
function changeStatus(b,status) {
  b.finished=status===3;
  b.read=status===2?0:Date.now();
  b.page=b.finished?b.count-1:0;
}
function manageTags() {
  modal('添加 / 管理标签',`<form class="row" id="newTag"><input required maxlength="26" aria-label="标签名" placeholder="输入新标签" autofocus><button class="primary">添加标签</button></form><div class="manageList">${state.tags.map((t,i)=>`<div class="row">${esc(t)} <small>${getBooks().filter(b=>b.tags.includes(t)).length} 部</small> ${button('renameTag',icon('edit'),i,'plain push','重命名')}${button('deleteTag',icon('trash'),i,'plain red','删除标签')}</div>`).join('')}</div>`);
  $('#newTag').onsubmit=e=>{
    e.preventDefault();
    const name=$('#newTag input').value.trim();
    if(!validTag(name)) return;
    state.tags.push(name); save(); render(); manageTags();
  };
}
function validTag(name) {
  if (name && !name.startsWith('-') && !state.tags.includes(name)) return true;
  toast('标签不能为空、重复或以减号开头');return false;
}
function updateTag(i,remove) {
  const old=state.tags[i];
  formDialog(remove?'删除标签':'重命名标签',remove?`<p>从全部漫画和组合中移除「${esc(old)}」？</p>`:`<input required name="tag" aria-label="标签名" maxlength="26" value="${esc(old)}">`,async data=>{
    const name=remove?'':data.get('tag').trim();
    if (!remove && !validTag(name)) return false;
    const replace=tags=>tags.map(t=>t===old?name:t==='-'+old?(name?'-'+name:''):t).filter(Boolean);
    state.tags=replace(state.tags);
    filters.tags=replace(filters.tags);
    state.presets=state.presets.map(([title,...tags])=>[title,...replace(tags)]).filter(p=>p.length>1);
    for (const b of getBooks().filter(b=>b.tags.includes(old))) { b.tags=replace(b.tags); await saveBook(b); }
  },remove?'删除':'保存',remove);
}
function combination() {
  const draft={...filters,tags:[...filters.tags]};
  const pool=groupBooks();
  formDialog('组合筛选器',`<p>点击标签切换「包含 → 排除 → 不限」。排除项始终生效。</p>
    <div class="segments" id="combineLogic"><button type="button">AND 全部包含</button><button type="button">OR 满足其一</button></div>
    <div id="cloud" class="row wrap"></div><div class="row"><button type="button" class="plain" id="clearTags">清空标签</button><span class="push" id="preview"></span></div>
    <input name="name" maxlength="24" placeholder="输入名称可将 AND 组合存为常用推荐" aria-label="新组合名称">
    <div id="saved" class="row wrap"></div>`,data=>{
      const name=data.get('name')?.trim();
      if (name) {
        if(!draft.tags.length || state.presets.some(p=>p[0]===name)) {toast('请选择标签并使用新名称');return false;}
        state.presets.push([name,...draft.tags]);
      }
      filters=draft;
    },'应用筛选');
  const draw=()=>{
    $('#combineLogic').querySelectorAll('button').forEach((btn,i)=>{
      const logic=i?'or':'and';btn.classList.toggle('current',draft.logic===logic);
      btn.onclick=()=>{draft.logic=logic;draw();};
    });
    $('#dialog [name=name]').disabled=draft.logic==='or';
    $('#cloud').innerHTML=state.tags.map((t,i)=>{
      const yes=draft.tags.includes(t),no=draft.tags.includes('-'+t);
      return `<button type="button" data-i="${i}" class="${yes?'outlined':no?'red exclude':''}">${yes?'+ ':no?'− ':''}${esc(t)} <small>${pool.filter(b=>b.tags.includes(t)).length}</small></button>`;
    }).join('');
    $('#preview').textContent=`匹配 ${filterBooks(pool,draft).length} / ${pool.length} 部`;
    $('#saved').innerHTML=state.presets.map(([name],i)=>`<button type="button" data-i="${i}" title="移除此推荐">${esc(name)} ${icon('close')}</button>`).join('');
  };
  $('#cloud').onclick=e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const t=state.tags[btn.dataset.i],yes=draft.tags.includes(t),no=draft.tags.includes('-'+t);
    draft.tags=draft.tags.filter(v=>v!==t && v!=='-'+t);
    if (!no) draft.tags.push(yes?'-'+t:t);
    draw();
  };
  $('#saved').onclick=e=>{
    const btn=e.target.closest('button');if(!btn)return;
    state.presets.splice(+btn.dataset.i,1);save();draw();render();
  };
  $('#clearTags').onclick=()=>{draft.tags=[];draw();};
  draw();
}
function withSelection(fn) {
  if (!selected.size) return toast('请先选择漫画');
  fn([...selected].map(byId));
}
async function applyBooks(books,fn) {
  for (const b of books) {fn(b);await saveBook(b);}
  selected.clear(); render();
}
function confirmRemove(books) {
  formDialog('移出画廊',`<p>确认移除${books.length===1?'「'+esc(books[0].title)+'」':`所选 ${books.length} 部漫画`}？浏览器中的副本和阅读记录将一起删除。原文件不受影响。</p>`,async()=>{
    for(const b of books) await removeBook(b);
    selected.clear();
  },'确认移除',true);
}
async function exportBooks() {
  const books=batch && selected.size ? [...selected].map(byId) : results;
  if (!books.length) return toast('当前没有可导出的漫画');
  const files={}, records=[];
  try {
    for(const {cover,urls,sizes,...book} of books) {
      // Browsers can block canvas export of file:// images. Use pre-scaled examples offline.
      const bytes=urls?sampleCovers[cover.split('/').pop().split('.')[0]]:cover.split(',')[1];
      const path=`covers/${book.id}.webp`;
      files[path]=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
      records.push({...book,cover:path});
    }
    files['library.json']=fflate.strToU8(JSON.stringify({groups:state.groups,tags:state.tags,presets:state.presets,books:records},null,2));
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'}));
    link.download='MangaFilterPro-'+Date.now()+'.zip';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    toast(`已导出 ${books.length} 部漫画的书目和封面`);
  } catch {toast('导出失败，请检查封面是否可读取');}
}
Object.assign(actions,{
  filter:combination, tags:manageTags, renameTag:i=>updateTag(i,false),deleteTag:i=>updateTag(i,true),
  edit:editBook,start:id=>openComic(byId(id),0),marks:id=>pageMenu(byId(id),true),
  newGroup:()=>groupForm(false), renameGroup:()=>groupForm(true),
  deleteGroup:()=>{
    if(importing)return toast('请等待导入完成');
    const id=state.group;
    formDialog('删除画廊库','<p>库内作品将移到第一个画廊库，阅读进度会保留。</p>',async()=>{
      await applyBooks(getBooks().filter(b=>b.group===id),b=>b.group='main');
      state.groups=state.groups.filter(g=>g.id!==id);switchGroup('main');
    },'移入并删除库',true);
  },
  move:()=>withSelection(books=>formDialog('移动漫画',`<label>移动 ${books.length} 部漫画到<select name="group">${groupOptions()}</select></label>`,data=>applyBooks(books,b=>b.group=data.get('group')))),
  batchTags:()=>withSelection(books=>formDialog('批量管理标签',`<label>操作<select name="op">${option('add','添加标签')+option('remove','移除标签')}</select></label><label>标签<select name="tag" required>${state.tags.map(t=>option(t,t)).join('')}</select></label>`,data=>applyBooks(books,b=>{
    const tag=data.get('tag');b.tags=b.tags.filter(t=>t!==tag);if(data.get('op')==='add') b.tags.push(tag);
  }))),
  finish:()=>withSelection(books=>applyBooks(books,b=>changeStatus(b,3))),
  unread:()=>withSelection(books=>applyBooks(books,b=>changeStatus(b,2))),
  remove:()=>withSelection(confirmRemove), removeOne:id=>confirmRemove([byId(id)]), export:exportBooks,
  clear:()=>{
    if(importing)return toast('请等待导入完成');
    formDialog('清空数据',`<p>删除所有画廊库中本地导入的 ${localBooks.length} 部漫画及其阅读记录，重置标签、画廊和设置。原文件不受影响。</p><label class="option">恢复内置示例<input type="checkbox" name="examples"></label>`,async data=>{
      if(db)await transaction(['books','pages'],'readwrite',(books,pages)=>{books.clear();pages.clear();});
      localStorage.removeItem('mfp-state-v1');
      if(!data.has('examples'))localStorage.setItem('mfp-state-v1',JSON.stringify({samples:Object.fromEntries(examples.map(b=>[b.id,{deleted:true}]))}));
      location.reload();return false;
    },'确认清空',true);
  }
});
