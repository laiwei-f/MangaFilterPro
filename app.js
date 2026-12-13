'use strict';
const dialog = $('#dialog'), shelf = $('#shelf'), query = $('#query');
const statusNames = ['全部','在读','未读','已看完'];
const sorts = ['最新添加','最早添加','最受喜爱','最高评分','页数最多','页数最少'];
const compare = [
  (a,b) => b.added-a.added, (a,b) => a.added-b.added,
  (a,b) => b.fav-a.fav || b.rating-a.rating, (a,b) => b.rating-a.rating,
  (a,b) => b.count-a.count, (a,b) => a.count-b.count
];
const statusOf = b => b.finished ? 3 : b.read ? 1 : 2;
const selected = new Set();
// Keep a search, sort or favourite change from replaying every landing animation.
const stamped = new Set();
shelf.addEventListener('animationend', e => {
  if (e.animationName === 'stamp-in') stamped.add(e.target.closest('.cover').dataset.value);
});
const groupBooks = () => getBooks().filter(b => b.group === state.group && (!state.localOnly || !b.urls));
const emptyFilter = () => ({tags: [], logic: 'and', author: '', status: 0});
let filters = emptyFilter(), matrix = false, batch = false, results = [], tipTimer;

function toast(text, delay = 2700) {
  const node = $('#toast');
  (dialog.open ? dialog : document.body).append(node);
  clearTimeout(tipTimer);
  node.textContent = text;
  node.hidden = false;
  if (delay) tipTimer = setTimeout(() => node.hidden = true, delay);
}
function modal(title, html) {
  if (dialog.querySelector('#toast')) document.body.append($('#toast'));
  dialog.innerHTML = `<div class="dialogHead row"><h2>${esc(title)}</h2><button class="plain push" data-action="close" aria-label="关闭">${icon('close')}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.addEventListener('close', () => {
  if (dialog.querySelector('#toast')) document.body.append($('#toast'));
});
dialog.onclick = e => {
  if (e.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
};
const button = (action, label, value='', cls='', title='') => `<button data-action="${action}" data-value="${esc(value)}" class="${cls}" ${title ? `title="${esc(title)}"` : ''}>${label}</button>`;
const option = (value,label) => `<option value="${esc(value)}">${esc(label)}</option>`;
const on = (selector, yes) => $(selector).classList.toggle('current',yes);
const sameTags = (a,b) => a.length === b.length && a.every(t => b.includes(t));
function matches(b, terms) {
  const fields = {标题:b.title, 作者:b.author, 标签:b.tags.join(' '), 语言:b.language, 格式:b.format};
  const all = Object.values(fields).join(' ').toLowerCase();
  return terms.every(term => {
    const negative = term.startsWith('-');
    const word = negative ? term.slice(1) : term;
    const field = word.match(/^(标题|作者|标签|语言|格式)[:：](.*)$/);
    const score = word.match(/^(评分|页数)(>=|<=|>|<|=)(\d+(?:\.\d+)?)$/);
    let hit;
    if (field) hit = fields[field[1]].toLowerCase().includes(field[2]);
    else if (score) {
      const v = score[1] === '评分' ? b.rating : b.count, n = +score[3];
      hit = {'>':v>n,'<':v<n,'=':v===n,'>=':v>=n,'<=':v<=n}[score[2]];
    } else if (word === '收藏') hit = b.fav;
    else if (word === '书签') hit = !!b.marks.length;
    else hit = all.includes(word);
    return negative ? !hit : hit;
  });
}
function filterBooks(books, f) {
  const include = f.tags.filter(t => !t.startsWith('-'));
  const exclude = f.tags.filter(t => t.startsWith('-')).map(t => t.slice(1));
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return books.filter(b => (!f.author || b.author === f.author) && (!f.status || statusOf(b) === f.status)
    && !exclude.some(t => b.tags.includes(t))
    && (!include.length || include[f.logic==='and'?'every':'some'](t => b.tags.includes(t)))
    && (!terms.length || matches(b,terms)));
}
function switchGroup(id) {
  state.group = id;
  batch = false;
  matrix = false;
  selected.clear();
  actions.reset();
  save();
}
function theme() {
  document.documentElement.classList.toggle('dark',state.night);
  $('#theme').innerHTML = state.night ? icon('moon')+'夜间黑' : icon('sun')+'暖纸白';
}
function updateSize() {
  $('#size').value = state.size;
  $('#px').textContent = state.size+'px';
  const gap = parseFloat(getComputedStyle(shelf).columnGap) || 16;
  const width = shelf.clientWidth;
  const base = width < 560 ? 176 : Math.max(184, Math.min(360, (width+gap)/5-gap));
  const columns = Math.max(1,Math.round((width+gap)/(base*state.size/240+gap)));
  shelf.style.setProperty('--columns',columns);
}
function render() {
  const all = getBooks().filter(b => !state.localOnly || !b.urls);
  const books = groupBooks();
  theme();
  on('nav [data-action=gallery]',!matrix);
  on('nav [data-action=matrix]',matrix);
  on('[data-action=local]',state.localOnly);
  $('#groups').innerHTML = state.groups.map(g => {
    const active = g.id === state.group;
    return `<div class="tab row ${active?'current':''}">${button('group',esc(g.name)+` <span>${all.filter(b=>b.group===g.id).length}</span>`,g.id)}${active ? button('renameGroup',icon('edit'),'','','重命名画廊库')+(g.id==='main'?'':button('deleteGroup',icon('close'),'','','删除画廊库')) : ''}</div>`;
  }).join('');
  $('#summary').textContent = `共 ${state.groups.length} 个画廊库 · 总收录 ${all.length} 部`;
  $('#presets').innerHTML = state.presets.map(([name,...tags],i)=>button('preset',esc(name),i,sameTags(tags,filters.tags) ? 'current' : '')).join('');
  const authors = [...new Set(books.map(b=>b.author))].sort(natural.compare);
  if (!authors.includes(filters.author)) filters.author = '';
  $('#author').innerHTML = option('',`全部作者 (${authors.length})`)+authors.map(a=>option(a,a)).join('');
  $('#author').value = filters.author;
  $('#logic').querySelectorAll('button').forEach(btn=>btn.classList.toggle('current',btn.dataset.value===filters.logic));
  $('#statuses').innerHTML = statusNames.map((s,i)=>button('status',s+(i===3?` (${books.filter(b=>b.finished).length})`:''),i,i===filters.status?'current':'')).join('');
  $('#sort').innerHTML = '排序:'+sorts.map((s,i)=>button('sort',s,i,i===state.order?'outlined':'plain')).join('');
  $('#filterCount').textContent = filters.tags.length;
  const filtering = filters.tags.length || filters.author || filters.status || query.value.trim();
  $('#filterSummary').innerHTML = filtering ? '当前筛选 '+filters.tags.map((t,i)=>button('untag',esc(t)+icon('close'),i,t.startsWith('-')?'red':'outlined')).join('')+button('reset','重置筛选','','plain accent') : '当前未应用标签筛选。拖放文件夹或 ZIP / CBZ 到窗口即可导入当前画廊库；封面将自动压缩为同尺寸 WebP 保存。';
  for (const v of ['list','grid']) on(`[data-action=${v}]`,v===state.view);
  on('[data-action=batch]',batch);
  results = filterBooks(books,filters).sort(compare[state.order]);
  $('#result').innerHTML = `已筛选 <b>${results.length}</b> / ${books.length} 部`;
  shelf.className = matrix ? 'matrix' : state.view;
  updateSize();
  for (const id of selected) if (!results.some(b => b.id === id)) selected.delete(id);
  renderBatch();
  if (!results.length) {
    shelf.innerHTML = `<div class="empty panel">${icon('book')}<h2>${filtering?'没有匹配的漫画':'这个画廊库还没有漫画'}</h2>${filtering ? button('reset','重置筛选','','outlined') : button('files','导入压缩包或图片','','primary')}</div>`;
  } else if (matrix) renderMatrix();
  else shelf.innerHTML = results.map(card).join('');
}
function card(b) {
  if (!b.finished) stamped.delete(b.id);
  const n = b.page+1, progress = b.finished ? 100 : b.read ? n*100/b.count : 0;
  const language = {'中文':'CHINESE','日文':'JAPANESE','英文':'ENGLISH','韩文':'KOREAN'}[b.language] || 'OTHER';
  const action = batch ? 'choose' : 'read';
  return `<article class="card ${b.finished?'finished':''} ${selected.has(b.id)?'chosen':''}">
    <button class="cover" data-action="${action}" data-value="${b.id}" aria-label="${batch?'选择':'阅读'}${esc(b.title)}">
      <img src="${b.cover}" loading="lazy" alt="">
      <span class="badges row">${b.finished ? `<em class="complete">${icon('done')} 已看完</em>` : b.read ? `<em class="ongoing">在读 ${n}/${b.count}</em>` : ''}<em>${b.count}P</em></span>
      ${b.finished ? `<span class="stamp${stamped.has(b.id)?'':' fresh'}">已 阅</span>`:''}
      ${batch?`<span class="tick">${selected.has(b.id)?icon('check'):''}</span>`:''}
      <span class="meta row"><small>${language}</small><small>${esc(b.format)}</small><strong class="row push">${icon('star')} ${b.rating?b.rating.toFixed(2):'未评分'}</strong></span>
      <span class="progress" style="width:${progress}%"></span>
    </button>
    <div class="details"><div class="row title">${button(action,esc(b.title),b.id,'plain',b.title)}${button('edit',icon('dots'),b.id,'plain','编辑信息、评分和标签')}</div>
    <div class="row author">${button('author',esc(b.author),b.author,'plain')}${button('favorite',icon('heart'),b.id,'plain push '+(b.fav?'liked':''),b.fav?'取消收藏':'收藏')}</div>
    <div class="tags row wrap">${b.tags.map(t=>button('tag',esc(t),t)).join('')}${button('edit',icon('plus'),b.id,'plain','编辑标签')}</div></div>
  </article>`;
}
function renderMatrix() {
  shelf.innerHTML = `<table><thead><tr><th>漫画 / 标签</th>${state.tags.map(t=>`<th>${button('tag',esc(t),t,'plain')}</th>`).join('')}</tr></thead><tbody>${results.map(b=>`<tr><td>${button(batch?'choose':'read',esc(b.title),b.id,selected.has(b.id)?'current':'plain')}</td>${state.tags.map((t,i)=>`<td>${button('cell',icon(b.tags.includes(t)?'check':'plus'),b.id+':'+i,b.tags.includes(t)?'current':'plain',b.title+' · '+t)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function renderBatch() {
  $('#batchBar').hidden = !batch;
  if (!batch) return;
  $('#batchBar').innerHTML = `已选择 ${selected.size} 部`+[['all','全选 / 取消'],['batchTags','添加或移除标签'],['move','移动到…'],['finish','标为已看完'],['unread','标为未读'],['remove','移除'],['batch','完成']].map(([a,s])=>button(a,s,'',a==='remove'?'red':a==='batch'?'primary push':'')).join('');
}
function toggleTag(tags,t) {
  return tags.includes(t) ? tags.filter(a=>a!==t) : [...tags,t];
}
const actions = {
  moreTools: () => {
    const expanded=$('#library').classList.toggle('expanded');
    $('#moreTools').setAttribute('aria-expanded',expanded);
    $('#moreTools').innerHTML=icon(expanded?'close':'sliders')+(expanded?'收起工具':'筛选与管理');
  },
  close: () => dialog.close(), gallery: () => { matrix = false; render(); },
  matrix: () => { matrix = true; render(); },
  theme: () => { state.night = !state.night; theme(); save(); },
  folder: () => $('#folder').click(), single: () => $('#single').click(), files: () => $('#files').click(),
  local: () => { state.localOnly = !state.localOnly; switchGroup(state.group); },
  group: switchGroup,
  reset: () => { filters=emptyFilter(); query.value=''; render(); },
  preset: i => { const tags = state.presets[i].slice(1); filters.tags = sameTags(filters.tags,tags)?[]:tags; filters.logic='and'; render(); },
  logic: value => { filters.logic=value; render(); },
  status: value => { filters.status=+value; render(); },
  author: value => { filters.author=value; render(); },
  sort: value => { state.order=+value; save(); render(); },
  tag: t => { filters.tags=toggleTag(filters.tags.filter(a=>a!=='-'+t),t); render(); },
  untag: i => { filters.tags.splice(+i,1); render(); },
  cell: value => {
    const [id,i]=value.split(':'), b=byId(id);
    b.tags=toggleTag(b.tags,state.tags[i]); saveBook(b);
    const {scrollLeft,scrollTop}=shelf;
    render(); shelf.scrollLeft=scrollLeft; shelf.scrollTop=scrollTop;
  },
  grid: () => { state.view='grid'; save(); actions.gallery(); },
  list: () => { state.view='list'; save(); actions.gallery(); },
  read: id => openComic(byId(id)),
  favorite: id => { const b=byId(id); b.fav=!b.fav; saveBook(b); render(); },
  batch: () => { batch=!batch; selected.clear(); render(); },
  choose: id => { if(selected.has(id)) selected.delete(id); else selected.add(id); render(); },
  all: () => { if(selected.size===results.length) selected.clear(); else results.forEach(b=>selected.add(b.id)); render(); },
  syntax: () => modal('检索语法',`<p>多个条件用空格分隔，需同时满足。在关键词前加减号可排除匹配项。</p><div class="examples">${['作者:井上','标签:奇幻 -热血','评分>=4.8 页数>3','收藏','书签','格式:ZIP','语言:中文'].map(t=>button('example',esc(t),t)).join('')}</div><p>点击示例直接试用。也可以直接搜索标题、作者、语言、格式和标签。按 / 聚焦搜索框。</p>`),
  example: term => { dialog.close(); query.value=term; render(); query.focus(); }
};
query.oninput = render;
$('#author').onchange = e => actions.author(e.target.value);
$('#size').oninput = e => {state.size=+e.target.value; updateSize(); save();};
window.addEventListener('resize',updateSize);
document.addEventListener('keydown', e=>{
  if (dialog.open || !$('#reader').hidden || e.target.matches('input,select,textarea')) return;
  if (e.key==='/') { e.preventDefault(); query.focus(); }
  if (e.key==='Escape' && batch) actions.batch();
});
document.addEventListener('click', e=>{
  const btn=e.target.closest('[data-action]');
  if (btn) actions[btn.dataset.action](btn.dataset.value,btn);
});
document.addEventListener('DOMContentLoaded',async()=>{
  render();
  try {
    db=await database();
    localBooks=await transaction(['books'],'readonly',s=>s.getAll());
    render();
  } catch { toast('本地存储不可用，请用普通浏览器窗口打开'); }
});
