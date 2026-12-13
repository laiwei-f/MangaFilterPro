'use strict';
const reader = $('#reader'),
  stage = $('#stage'),
  pages = $('#pages');
let active = null,
  zoom = 100,
  previousScroll = 0,
  readerObserver, thumbObserver, frame = 0;
const double = () => state.mode === 'double';
const scrolling = () => state.mode === 'scroll';
const spreadStart = i => double() && i > 0 ? i - (i % 2 === 0 ? 1 : 0) : i;

function visiblePages() {
  const first = spreadStart(active.page);
  return double() && first && first + 1 < active.count ? [first, first + 1] : [first];
}

// Only keep blobs near the viewport, including in the page picker.
function release(img) {
  if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  img.removeAttribute('src');
}

function lazyPages(root, book) {
  const observer = new IntersectionObserver(entries => {
    for (const {
        target: img,
        isIntersecting
      }
      of entries) {
      if (!isIntersecting) {
        release(img);
        continue
      }
      if (img.hasAttribute('src')) continue;
      const index = +img.dataset.index;
      if (book.urls) {
        img.src = book.urls[index];
        continue
      }
      transaction(['pages'], 'readonly', s => s.get([book.id, index])).then(blob => {
        if (!blob) throw new Error();
        if (img.isConnected && !img.hasAttribute('src')) img.src = URL.createObjectURL(blob);
      }).catch(() => toast('无法读取第 ' + (index + 1) + ' 页'));
    }
  }, {
    root,
    rootMargin: '125% 100%'
  });
  root.querySelectorAll('img').forEach(img => observer.observe(img));
  return observer;
}

function clearPages() {
  cancelAnimationFrame(frame);
  readerObserver?.disconnect();
  pages.querySelectorAll('img').forEach(release);
  pages.replaceChildren();
}

function remember() {
  active.read = Date.now();
  if (visiblePages().at(-1) === active.count - 1) active.finished = true;
  saveBook(active);
  const n = active.page + 1;
  $('#edition').textContent = active.edition || '本地漫画';
  $('#jump').max = $('#seek').max = active.count;
  $('#jump').value = $('#seek').value = n;
  $('#total').textContent = active.count;
  const marked = active.marks.includes(active.page),
    mark = $('[data-action="mark"]');
  mark.classList.toggle('marked', marked);
  mark.title = marked ? '取消书签 (B)' : '添加书签 (B)';
  $('[data-action="prev"]').disabled = active.page === 0;
  $('[data-action="next"]').disabled = visiblePages().at(-1) === active.count - 1;
}

function sizePages() {
  if (!active) return;
  stage.classList.toggle('zoomed', zoom > 100);
  const width = stage.clientWidth - 12 - (double() ? 1 : 0),
    height = stage.clientHeight - 12;
  const figures = [...pages.children];
  const sum = scrolling() ? 1 : figures.reduce((n, el) => n + Number(el.dataset.ratio), 0);
  const h = Math.min(width / sum, state.fit === 'width' ? Infinity : height);
  for (const figure of figures) {
    const ratio = +figure.dataset.ratio;
    const w = scrolling() ? Math.min(width, state.fit === 'width' ? Infinity : 920) : h * ratio;
    figure.style.width = `${w*zoom/100}px`;
  }
  $('#zoom').textContent = zoom + '%';
}

function alignPage() {
  stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  stage.scrollTop = scrolling() ? pages.children[active.page].offsetTop : 0;
}

function renderPages() {
  clearPages();
  pages.className = state.mode + (state.rtl ? ' rtl' : '');
  const indexes = scrolling() ? Array.from({
    length: active.count
  }, (_, i) => i) : visiblePages();
  for (const i of indexes) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    figure.dataset.ratio = figure.style.aspectRatio = String(active.sizes?.[i] || .68);
    img.alt = `${active.title} · 第 ${i+1} 页`;
    img.draggable = false;
    img.dataset.index = i;
    img.onload = () => {
      if (!figure.isConnected || !active || active.sizes?.[i]) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      if (Math.abs(+figure.dataset.ratio - ratio) < .0001) return;
      figure.dataset.ratio = figure.style.aspectRatio = String(ratio);
      sizePages();
      alignPage();
    };
    figure.append(img);
    pages.append(figure);
  }
  sizePages();
  alignPage();
  remember();
  readerObserver = lazyPages(stage, active);
}

function setPage(index) {
  if (!active || !Number.isFinite(index)) return;
  const i = Math.max(0, Math.min(active.count - 1, Math.round(index)));
  active.page = i;
  if (scrolling()) {
    alignPage();
    remember()
  } else renderPages();
}

function turn(delta) {
  const indexes = visiblePages();
  const index = delta > 0 ? indexes.at(-1) + 1 : spreadStart(indexes[0] - 1);
  if (index < 0 || index >= active.count) return;
  setPage(index);
}

function openComic(book, index = book.page) {
  if (dialog.open) dialog.close();
  previousScroll = window.scrollY;
  active = book;
  zoom = 100;
  document.body.classList.add('reading');
  $('#library').inert = true;
  reader.hidden = false;
  $('#readerName').textContent = book.title;
  document.title = `${book.title} · MangaFilterPro`;
  active.page = index;
  renderPages();
  stage.focus({
    preventScroll: true
  });
}

function closeComic() {
  if (document.fullscreenElement) document.exitFullscreen();
  clearPages();
  active = null;
  reader.hidden = true;
  $('#library').inert = false;
  document.body.classList.remove('reading', 'hide-hud');
  document.title = 'MangaFilterPro · 本地漫画阅读器';
  render();
  window.scrollTo({
    top: previousScroll,
    behavior: 'instant'
  });
}

function resizeZoom(amount) {
  zoom = amount ? Math.min(300, Math.max(30, zoom + amount)) : 100;
  const x = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth,
    y = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
  sizePages();
  stage.scrollLeft = x * stage.scrollWidth - stage.clientWidth / 2;
  stage.scrollTop = y * stage.scrollHeight - stage.clientHeight / 2;
}

function addBookmark() {
  const i = active.page,
    idx = active.marks.indexOf(i);
  if (idx >= 0) active.marks.splice(idx, 1);
  else active.marks.push(i);
  active.marks.sort((a, b) => a - b);
  remember();
  toast(idx >= 0 ? '已移除书签' : `已收藏第 ${i+1} 页书签`);
}

function pageMenu(book, marksOnly = false) {
  const indexes = marksOnly ? book.marks : Array.from({
    length: book.count
  }, (_, i) => i);
  modal(marksOnly ? '我的书签' : '页面目录', `<div class="thumbGrid">${indexes.map(i=>`<button data-n="${i}" class="${book.page===i?'current':''}"><span>${book.marks.includes(i)?'◆ ':''}${i+1}</span><img data-index="${i}" alt="第 ${i+1} 页"></button>`).join('')}</div>`);
  const grid = $('.thumbGrid');
  grid.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const index = +button.dataset.n;
    dialog.close();
    if (active) setPage(index);
    else openComic(book, index);
  };
  thumbObserver = lazyPages(grid, book);
  grid.querySelector('.current')?.scrollIntoView({
    block: 'nearest'
  });
}
dialog.addEventListener('close', () => {
  thumbObserver?.disconnect();
  dialog.querySelectorAll('.thumbGrid img').forEach(release);
  if (active) stage.focus({
    preventScroll: true
  });
});

function preferences() {
  modal('阅读设置', `<label class="settingRow">翻页方向<select id="direction"><option value="ltr">从左到右</option><option value="rtl">从右到左</option></select></label>
    <label class="settingRow">阅读模式<select id="pageMode"><option value="single">单页</option><option value="double">双页</option><option value="scroll">连续滚动</option></select></label>
    <label class="settingRow">页面大小<select id="fitMode"><option value="page">自动适应</option><option value="width">适应宽度</option></select></label>
    <label class="option">夜间模式<input type="checkbox" id="readingDark" ${state.night?'checked':''}></label><p>点击画面中央显示或隐藏工具栏。双页阅读时，封面单独显示。</p>`);
  $('#direction').value = state.rtl ? 'rtl' : 'ltr';
  $('#pageMode').value = state.mode;
  $('#fitMode').value = state.fit;
  $('#direction').onchange = e => {
    state.rtl = e.target.value === 'rtl';
    save();
    renderPages()
  };
  $('#pageMode').onchange = e => {
    state.mode = e.target.value;
    save();
    renderPages()
  };
  $('#fitMode').onchange = e => {
    state.fit = e.target.value;
    zoom = 100;
    save();
    renderPages()
  };
  $('#readingDark').onchange = actions.theme;
}
Object.assign(actions, {
  back: closeComic,
  prev: () => turn(-1),
  next: () => turn(1),
  mark: addBookmark,
  thumbs: () => pageMenu(active),
  prefs: preferences,
  minus: () => resizeZoom(-10),
  plus: () => resizeZoom(10),
  resetZoom: () => resizeZoom(0),
  full: async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen()
    } catch {
      toast('当前窗口不支持全屏')
    }
  }
});
$('#seek').oninput = e => setPage(+e.target.value - 1);
$('#jump').onchange = e => setPage(+e.target.value - 1);
$('#jump').onkeydown = e => {
  if (e.key === 'Enter') stage.focus()
};
document.addEventListener('keydown', e => {
  if (!active || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeComic();
    return
  }
  if (e.target.matches('input,select,textarea')) return;
  const key = e.key.toLowerCase();
  const mapping = {
    arrowleft: () => turn(state.rtl ? 1 : -1),
    arrowright: () => turn(state.rtl ? -1 : 1),
    ' ': actions.next,
    pagedown: actions.next,
    pageup: actions.prev,
    b: addBookmark,
    f: actions.full,
    '+': actions.plus,
    '=': actions.plus,
    '-': actions.minus,
    home: () => setPage(0),
    end: () => setPage(active.count - 1)
  };
  if (mapping[key]) {
    e.preventDefault();
    mapping[key]()
  }
});
stage.onscroll = () => {
  if (!active || !scrolling()) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const pointer = stage.scrollTop + stage.clientHeight * .32;
    let index = pages.children.length - 1;
    if (stage.scrollHeight - stage.scrollTop - stage.clientHeight > 1) {
      while (index > 0 && pages.children[index].offsetTop > pointer) index--;
    }
    if (index !== active.page) {
      active.page = index;
      remember()
    }
  });
};
let lastWheel = 0,
  pressPoint = null;
stage.addEventListener('wheel', e => {
  if (e.ctrlKey || scrolling() || stage.scrollHeight > stage.clientHeight + 1 || Math.abs(e.deltaY) < 12) return;
  e.preventDefault();
  if (performance.now() - lastWheel < 230) return;
  lastWheel = performance.now();
  turn(Math.sign(e.deltaY));
}, {
  passive: false
});
stage.onpointerdown = e => {
  pressPoint = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
};
stage.onpointercancel = () => pressPoint = null;
stage.onpointerup = e => {
  if (!pressPoint) return;
  const dx = e.clientX - pressPoint[0],
    dy = e.clientY - pressPoint[1];
  pressPoint = null;
  if (Math.abs(dy) > 20) return;
  const direction = state.rtl ? -1 : 1;
  if (Math.abs(dx) > 45 && !scrolling() && zoom <= 100) {
    turn(-direction * Math.sign(dx));
    return
  }
  if (Math.abs(dx) > 8 || e.clientX >= stage.clientWidth) return;
  const x = e.clientX / stage.clientWidth;
  if (x < .29 || x > .71) turn(x < .29 ? -direction : direction);
  else document.body.classList.toggle('hide-hud');
};
new ResizeObserver(() => {
  if (active) {
    sizePages();
    alignPage()
  }
}).observe(stage);
