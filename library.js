'use strict';
const $ = selector => document.querySelector(selector);
const esc = text => String(text).replace(/[&<>"']/g, s => `&#${s.charCodeAt(0)};`);
const icons = {
  filter: 'M3 3.5h18a1 1 0 0 1 .7 1.7L14 14v7l-4-2v-5L2.3 5.2A1 1 0 0 1 3 3.5Z',
  folderPlus: 'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM12 10v7m-3.5-3.5h7',
  archive: 'M7 22H5V2h10l5 5v15h-4M15 2v6h5M9 3h1m1 3h1M9 9h1m1 3h1m-3 3h3v4H9z',
  libs: 'M3 3v14q0 2 2 2h3M3 6h5m4-3h3l2 2h5v5H12zm0 11h3l2 2h5v5H12z',
  eyeOff: 'M2 2l20 20M5.8 5.8A19 19 0 0 0 1 12s4 8 11 8a10 10 0 0 0 5-1.5M9.3 4.4A11 11 0 0 1 12 4c7 0 11 8 11 8a20 20 0 0 1-2.8 4M9 9a4 4 0 0 0 6 6',
  sparkle: 'M10 4c1 7 2 8 9 9-7 1-8 2-9 9-1-7-2-8-9-9 7-1 8-2 9-9ZM19 1v6m-3-3h6M3 4v3M1.5 5.5h3',
  user: 'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 21v-2q0-5 7-5t7 5v2',
  command: 'm4 5 7 7-7 7m9 0h8',
  batch: 'M20 11v8q0 2-2 2H5q-2 0-2-2V5q0-2 2-2h11M8 11l4 4L22 4',
  download: 'M12 2v14m-6-6 6 6 6-6M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  done: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6',
  star: 'm12 2 3 6.5 7 1-5 5 1.1 7-6.1-3.4-6.1 3.4 1.1-7-5-5 7-1Z',
  panel: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M9 4v16',
  book: 'M12 6c-2-1.8-6-2.5-10-1v14c4-1.5 8-.8 10 1 2-1.8 6-2.5 10-1V5c-4-1.5-8-.8-10 1v14',
  shelf: 'M3 4h4v16H3zM10 4h3v16h-3zM15.5 5l3.3-.7 3 14.8-3.3.7z',
  clock: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3.5 2',
  heart: 'M12 20.7C9.3 18.5 2.2 13.4 2.2 8.9c0-5.4 6.1-7.6 9.8-3.1 3.7-4.5 9.8-2.3 9.8 3.1 0 4.5-7.1 9.6-9.8 11.8Z',
  bookmark: 'M5.5 5q0-2 2-2h9q2 0 2 2v16L12 17l-6.5 4Z',
  folder: 'M2.5 6q0-2 2-2H10l2.5 3h7q2 0 2 2v9q0 2-2 2h-15q-2 0-2-2Z',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  search: 'M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0M16 16l5 5',
  moon: 'M20.8 13.8A9 9 0 0 1 10.2 3.2a9 9 0 1 0 10.6 10.6Z',
  sun: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M20 4l-1.5 1.5m-13 13L4 20',
  settings: 'M9.5 4 10 2h4l.5 2 2.2 1.3 2.1-.5 2 3.5-1.5 1.6v4.2l1.5 1.6-2 3.5-2.1-.5-2.2 1.3-.5 2h-4l-.5-2-2.2-1.3-2.1.5-2-3.5 1.5-1.6V9.9L3.2 8.3l2-3.5 2.1.5ZM8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M4 5h1M4 12h1M4 19h1M9 5h12M9 12h12M9 19h12',
  sort: 'M4 6h10M4 11h7M4 16h4M17 5v15m-4-4 4 4 4-4',
  down: 'm6 9 6 6 6-6',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  back: 'M21 12H3m7-7-7 7 7 7',
  dots: 'M4 12h.1m7.9 0h.1m7.9 0h.1',
  close: 'm5 5 14 14M19 5 5 19',
  check: 'm4 12 5 5L20 6',
  sliders: 'M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7zm6 12h4v4h-4z',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  edit: 'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Zm10-10 5 5',
  trash: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v6m4-6v6',
  file: 'M5 3h9l5 5v13H5zM14 3v6h5M9 15h6m-3-3v6',
};

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="${name==='dots'?3.1:1.7}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(b => b.innerHTML = icon(b.dataset.icon));
const examples = [
  ['浪客行', '井上雄彦', '历史 武侠 插画', 'v33 4063286193 v3 v7 v35 v47', 2, 4.88],
  ['葬送的芙莉莲', '山田钟人 / 阿部司', '奇幻 冒险 治愈', '4098501813 4098501805 4098502852 4098504901', 1, 4.92],
  ['虫师', '漆原友纪', '奇幻 治愈 日常', '4063144887 4063142558 4063142841 4063143120', 4, 4.86],
  ['间谍过家家', '远藤达哉', '喜剧 校园 日常', '4088821831 4088820118 4088821203 4088822293', 4, 4.78],
  ['灌篮高手', '井上雄彦', '热血 少年 运动 校园', '4088716140 4088716116 4088716124 4088716132', 4, 4.95],
  ['咒术回战', '芥见下下', '奇幻 热血 校园', '4088815165 4088816080 4088816668 4088816722', 0, 4.66],
  ['排球少年！！', '古馆春一', '热血 少年 校园 运动', '4088704533 4088704827 4088705556', 0, 4.91],
  ['鬼灭之刃', '吾峠呼世晴', '奇幻 热血 冒险', '4088807235 4088807553 4088807952 4088808266', 0, 4.74],
  ['进击的巨人', '谏山创', '奇幻 冒险 科幻', '4063842762 4063843386 4063844102 4063844692', 0, 4.89],
  ['航海王', '尾田荣一郎', '热血 少年 冒险', '4088725093 4088725441 4088725697 4088725948', 0, 4.92],
  ['火影忍者', '岸本齐史', '热血 少年 冒险', '4088728408 4088728785 408872898X', 0, 4.79],
  ['小辣椒与萝卜头 · 飞行魔药', 'David Revoy', '奇幻 喜剧 治愈', 'cn1 cn2 cn3', 0, 4.8, 'main', '第 1 话 · 中文版'],
  ['小辣椒与萝卜头 · 彩虹魔药', 'David Revoy', '奇幻 喜剧 治愈', 'pep21 pep22 pep23 pep24 pep25 pep26', 0, 4.85, 'main', '第 2 话 · 中文版'],
  ['浪客行 · 山水篇', '井上雄彦', '历史 武侠 插画', 'v49 v1 v36 v13 v0', 0, 4.88, 'art', '插画集']
].map(([title, author, tags, ids, progress, rating, group = 'jp', edition], i) => {
  const urls = ids.split(' ').map(n => `assets/books/${n}.${/^\d/.test(n)?'jpg':'webp'}`);
  return {
    id: `ex${i}`,
    title,
    author,
    group,
    urls,
    cover: i === 11 ? 'assets/books/pepper.jpg' : urls[0],
    tags: tags.split(' '), rating,
    language: group === 'main' ? '中文' : '日文', format: '示例',
    count: urls.length,
    page: Math.max(progress - 1, 0),
    read: progress ? 10 - i : 0,
    finished: progress === urls.length,
    added: 20 - i,
    fav: [1, 6].includes(i),
    marks: i === 0 ? [1] : [],
    edition: edition || (i === 0 ? '插画集' : '封面集')
  };
});
const defaults = {
  night: false,
  view: 'grid',
  order: 0,
  mode: 'single',
  rtl: false,
  localOnly: false, group: 'jp', size: 240,
  fit: 'page',
  groups: [{id:'main', name:'默认画廊库'}, {id:'jp', name:'日漫'}, {id:'art', name:'插画集'}],
  tags: [...new Set(examples.flatMap(b => b.tags)), '压缩包漫画', '文件夹漫画'],
  presets: [ ['热血精选','热血','少年'], ['校园日常','校园','日常'], ['奇幻冒险','奇幻','冒险'], ['治愈避雷过滤组','治愈','-热血'], ['高清画集','插画'] ],
  samples: {}
};
const state = Object.assign(defaults, JSON.parse(localStorage.getItem('mfp-state-v1') || '{}'));
const save = () => localStorage.setItem('mfp-state-v1', JSON.stringify(state));
let db, localBooks = [];
const getBooks = () => [...localBooks, ...examples.filter(b => !b.deleted)];
const byId = id => [...localBooks, ...examples].find(b => b.id === id);
examples.forEach(b => Object.assign(b, state.samples[b.id]));

function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('manga-filter-pro', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('books', {
        keyPath: 'id'
      });
      req.result.createObjectStore('pages');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function transaction(stores, mode, work) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    tx.onabort = () => reject(tx.error);
    let request;
    try {
      request = work(...stores.map(name => tx.objectStore(name)))
    } catch (error) {
      tx.abort();
      reject(error);
      return
    }
    tx.oncomplete = () => resolve(request?.result);
  });
}

function saveBook(book) {
  if (book.urls) {
    const { urls, cover, ...metadata } = book;
    state.samples[book.id] = metadata;
    save();
    return;
  }
  return transaction(['books'], 'readwrite', s => s.put(book)).catch(() => toast('保存失败，请检查本地存储空间'));
}
async function removeBook(book) {
  if (book.urls) {
    book.deleted = true;
    saveBook(book);
    return
  }
  await transaction(['books', 'pages'], 'readwrite', (s, p) => {
    s.delete(book.id);
    p.delete(IDBKeyRange.bound([book.id, 0], [book.id, book.count]));
  });
  localBooks = localBooks.filter(b => b.id !== book.id);
}
const isImage = name => /\.(jpe?g|jfif|png|bmp|webp|gif|avif)$/i.test(name) && !/(^|[\\/])(__MACOSX|\.)/.test(name);
const natural = new Intl.Collator('zh-CN', {
  numeric: true,
  sensitivity: 'base'
});

function unzip(file) {
  return file.arrayBuffer().then(buffer => {
    let size = 0;
    const items = fflate.unzipSync(new Uint8Array(buffer), {
      filter(entry) {
        if (!isImage(entry.name)) return false;
        size += entry.originalSize;
        if (size > 800 * 1024 * 1024) throw new Error('解压后超过 800 MB，请解压后导入文件夹');
        return true;
      }
    });
    return Object.entries(items).sort(([a], [b]) => natural.compare(a, b)).map(([name, data]) => new File([data], name));
  });
}
async function prepare(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}
async function importBook(title, files, group, format) {
  if (!files.length) throw new Error('没有找到可阅读的图片');
  const id = crypto.randomUUID(),
    sizes = [],
    pages = [];
  let cover;
  for (const [i, file] of files.entries()) {
    if (i % 10 === 0) toast(`正在导入 ${title} · ${i+1} / ${files.length}`, 0);
    let img;
    try {
      img = await prepare(file)
    } catch {
      continue
    }
    const ratio = img.naturalWidth / img.naturalHeight;
    if (!cover) {
      const canvas = document.createElement('canvas');
      canvas.width = 420;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const w = Math.max(420, 560 * ratio);
      ctx.drawImage(img, (420-w)/2, 0, w, w/ratio);
      cover = canvas.toDataURL('image/webp', .83);
    }
    sizes.push(ratio);
    pages.push(file.slice(0, file.size, file.type));
  }
  if (!pages.length) throw new Error('图片无法读取，请检查文件');
  const book = {
    id,
    title,
    group,
    cover,
    sizes,
    author: title.match(/^\[([^\]]+)\]/)?.[1] || '本地画师',
    format, language: '中文', rating: 0, finished: false,
    tags: [format === '图片' ? '文件夹漫画' : '压缩包漫画'].filter(t => state.tags.includes(t)),
    count: pages.length,
    page: 0,
    read: 0,
    added: Date.now(),
    fav: false,
    marks: []
  };
  await transaction(['books', 'pages'], 'readwrite', (s, p) => {
    s.add(book);
    pages.forEach((file, i) => p.add(file, [id, i]));
  });
  localBooks.unshift(book);
  return files.length - pages.length;
}
let importing = false;
async function importFiles(entries, single = false) {
  if (!entries.length || importing) return;
  if (!db) return toast('浏览器未开启本地存储，无法导入');
  importing = true;
  dialog.close();
  const group = state.group;
  const queues = new Map(),
    archives = [];
  for (const {
      file,
      path
    }
    of entries) {
    if (/\.(zip|cbz)$/i.test(file.name)) archives.push(file);
    else if (isImage(path)) {
      const root = path.includes('/') ? (single ? path.split('/')[0] : path.slice(0,path.lastIndexOf('/'))) : '';
      if (!queues.has(root)) queues.set(root, []);
      queues.get(root).push({
        file,
        path
      });
    }
  }
  let count = 0,
    skipped = 0,
    error = '';
  const basename = file => file.name.replace(/\.[^.]+$/, '');
  async function add(title, read, format = '图片') {
    toast(`正在导入 ${title}`, 0);
    try {
      skipped += await importBook(title, await read(), group, format);
      count++
    } catch (e) {
      error = e?.name === 'QuotaExceededError' ? '本地存储空间不足' : e?.message?.match(/[\u4e00-\u9fff]/) ? e.message : `无法读取 ${title}，请检查文件或解压后导入`
    }
  }
  try {
    for (const [root, list] of queues) {
      list.sort((a, b) => natural.compare(a.path, b.path));
      await add(root.split('/').at(-1) || basename(list[0].file), () => list.map(i => i.file));
    }
    for (const f of archives) await add(basename(f), () => unzip(f), f.name.split('.').pop().toUpperCase());
    if (count) {
      state.order = 0;
      switchGroup(group);
    }
    toast([count ? `已导入 ${count} 部漫画` : '', skipped ? `跳过 ${skipped} 张损坏的图片` : '', error].filter(Boolean).join('，') || '请选择图片或 ZIP、CBZ 文件', 4000);
  } finally {
    importing = false
  }
}
for (const id of ['files', 'folder', 'single']) $('#' + id).onchange = e => {
  const entries = Array.from(e.target.files, file => ({
    file,
    path: file.webkitRelativePath || file.name
  }));
  e.target.value = '';
  importFiles(entries, id === 'single');
};
async function collect(entry) {
  if (entry.isFile) return [{
    file: await new Promise((ok, no) => entry.file(ok, no)),
    path: entry.fullPath.slice(1)
  }];
  const reader = entry.createReader(),
    result = [];
  while (true) {
    const batch = await new Promise((ok, no) => reader.readEntries(ok, no));
    if (!batch.length) return result;
    for (const item of batch) result.push(...await collect(item));
  }
}
window.ondragover = e => {
  e.preventDefault();
  if (!importing && $('#reader').hidden && e.dataTransfer.types.includes('Files')) $('#drop').hidden = false;
};
window.ondragleave = e => {
  if (!e.relatedTarget) $('#drop').hidden = true
};
window.ondrop = async e => {
  e.preventDefault();
  $('#drop').hidden = true;
  if (!$('#reader').hidden) return;
  try {
    const roots = Array.from(e.dataTransfer.items, i => i.webkitGetAsEntry?.()).filter(Boolean);
    const entries = roots.length ? (await Promise.all(roots.map(collect))).flat() : Array.from(e.dataTransfer.files, file => ({
      file,
      path: file.name
    }));
    await importFiles(entries);
  } catch {
    toast('读取失败，请使用导入按钮选择漫画')
  }
};
