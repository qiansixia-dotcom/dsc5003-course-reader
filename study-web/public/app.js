"use strict";

const token = document.querySelector('meta[name="study-token"]').content;
const content = document.querySelector("#content");
const state = {view: "library", library: null, deck: null, page: null, term: null, questions: [], quizIndex: 0, selected: null, result: null, attempt: null, dirty: false, generation: 0};
let visualImageURL = null;
let visualTimer = null;
let visualZoom = 100;
const titles = {guide: "中文总讲义", library: "课件库", reader: "阅读工作台", terms: "术语词典", practice: "进阶练习", mistakes: "错题复练", settings: "AI 设置"};
const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[character]));
const paragraphs = value => (Array.isArray(value) ? value : [value]).filter(Boolean).map(text => `<p>${escape(text)}</p>`).join("");
const deckPath = suffix => `/api/decks/${state.deck.id}${suffix || ""}`;
let toastTimeout;

function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => element.hidden = true, 6500);
}

async function api(path, body, headers = {}) {
  const response = await fetch(path, {method: body === undefined ? "GET" : "POST", headers: {"X-Study-Token": token, ...(body === undefined ? {} : {"Content-Type": "application/json"}), ...headers}, body: body === undefined ? undefined : JSON.stringify(body)});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "请求失败，请重试。");
  return data;
}

function task(action) {
  return async event => {
    try { await action(event); } catch (error) { toast(error.message); }
  };
}

function shortTitle(filename) {return databaseTitle(filename);}

async function refreshLibrary() {
  state.library = await api("/api/library");
  state.library.decks.sort((first, second) => databaseChapter(first.filename) - databaseChapter(second.filename) || first.filename.localeCompare(second.filename, "en", {numeric: true}));
  const select = document.querySelector("#deck-select");
  select.innerHTML = state.library.decks.map(deck => `<option value="${deck.id}">${escape(shortTitle(deck.filename))}</option>`).join("") || '<option value="">请先导入课件</option>';
  if (state.deck && state.library.decks.some(deck => deck.id === state.deck.id)) select.value = state.deck.id;
}

async function saveNote() {
  if (!state.dirty || !state.page || !state.deck) return;
  const textarea = document.querySelector("#note");
  if (!textarea) return;
  const slide = state.page;
  const note = textarea.value;
  await api(deckPath("/annotation"), {page: slide.number, note, starred: !!slide.annotation.starred});
  slide.annotation.note = note;
  if (state.page === slide && textarea.value === note) state.dirty = false;
  if (textarea.isConnected && textarea.value !== note) await saveNote();
}

async function chooseDeck(identifier) {
  await saveNote();
  state.deck = await api(`/api/decks/${identifier}`);
  state.page = null;
  state.term = null;
  localStorage.setItem("study5003-last-deck", identifier);
  document.querySelector("#deck-select").value = identifier;
}

async function ensureDeck() {
  if (state.deck) return true;
  const identifier = document.querySelector("#deck-select").value;
  if (identifier) { await chooseDeck(identifier); return true; }
  content.innerHTML = '<div class="empty">先导入一份 PPTX 或 PDF，开始你的学习。</div>';
  return false;
}

async function navigate(view, options = {}) {
  await saveNote();
  clearTimeout(visualTimer);
  const generation = ++state.generation;
  state.view = view;
  window.scrollTo({top: 0, behavior: "instant"});
  document.querySelector("#view-title").textContent = titles[view];
  document.querySelectorAll("[data-view]").forEach(button => {button.classList.toggle("active", button.dataset.view === view); button.setAttribute("aria-current", button.dataset.view === view ? "page" : "false");});
  if (view === "library") { await refreshLibrary(); if (generation === state.generation) renderLibrary(); }
  else if (view === "guide") {await loadGuide();}
  else if (view === "settings") {const settings = await api("/api/settings"); if (generation === state.generation) renderSettings(settings);}
  else if (view === "mistakes") {const mistakes = await api("/api/mistakes"); if (generation === state.generation) renderMistakes(mistakes);}
  else if (await ensureDeck()) {
    if (generation !== state.generation) return;
    if (view === "reader") await openPage(options.page || state.page?.number || state.deck.position || 1);
    if (view === "terms") renderTerms();
    if (view === "practice") await startPractice(options);
  }
}

function renderLibrary() {
  const data = state.library;
  content.innerHTML = `<section class="hero"><div class="hero-copy"><span class="eyebrow">UNDERSTAND FIRST. THEN CHALLENGE YOURSELF.</span><h2>把课件读懂，<br>把知识变成自己的。</h2><p>先用生活里的例子理解，再回到专业表达与公式。讲解可以慢一点，练习不只停在“我好像懂了”。</p><button data-act="resume">继续学习 ↗</button></div><div class="hero-art" aria-hidden="true"><div class="paper-stack"><b>YOUR NOTES, YOUR PACE</b>f(x) → 理解<span></span><span></span></div></div></section>
    <section class="stats"><div class="stat"><strong>${data.decks.length}</strong><span>已导入课件</span></div><div class="stat"><strong>${data.decks.reduce((sum, deck) => sum + deck.page_count, 0)}</strong><span>可阅读页面 · 非已掌握</span></div><div class="stat"><strong>${data.attempts}</strong><span>真实答题次数</span></div><div class="stat"><strong>${data.mistakes}</strong><span>待复练错题</span></div></section>
    <div class="section-head"><h2>我的课件 <span class="muted">/ MY MATERIALS</span></h2><p>PPTX · PDF · 保留原件</p></div><section class="deck-grid">${data.decks.map(deck => `<article class="deck-card"><div class="deck-top"><span class="file-icon">${deck.filename.endsWith("pdf") ? "PDF" : "PPTX"}</span><button class="subtle danger" data-act="archive" data-id="${deck.id}" aria-label="归档 ${escape(deck.filename)}">归档</button></div><h3>${escape(shortTitle(deck.filename))}</h3><div class="filename">${escape(deck.filename)}</div><div class="deck-meta"><span>${deck.page_count} 页</span><span>上次阅读：第 ${deck.position} 页</span></div><div class="deck-actions"><button data-act="read" data-id="${deck.id}">打开课件 →</button><button class="secondary" data-act="practice-deck" data-id="${deck.id}">练习</button></div></article>`).join("")}</section>
    <div class="dropzone" id="dropzone" tabindex="0" role="button"><strong>＋ 拖拽课件到这里，或点击导入</strong><small>支持多选 PPTX / 文字型 PDF，单文件不超过 40 MB；不修改原文件</small></div><div class="notice info">阅读：左侧逐页看原布局课件，右侧看对应讲解；尚未生成的新课件可点击“生成原页阅读视图”，支持缩略图、缩放与 PDF 下载。已有 Topic 3、4 共 77 页中文译读；其余完整翻译需配置 AI 并手动确认。系统转换的字体与复杂对象仍需核对原文件，不宣称与 PowerPoint 完全一致。</div>`;
  installDatabaseLibrary();
  const drop = document.querySelector("#dropzone");
  drop.onclick = () => document.querySelector("#file-input").click();
  drop.onkeydown = event => {if (event.key === "Enter" || event.key === " ") {event.preventDefault(); drop.click();}};
  drop.ondragover = event => {event.preventDefault(); drop.classList.add("drag");};
  drop.ondragleave = () => drop.classList.remove("drag");
  drop.ondrop = task(async event => {event.preventDefault(); drop.classList.remove("drag"); await upload(event.dataTransfer.files);});
}

let uploading = false;
async function upload(files) {
  if (uploading) return toast("正在导入，请等本批完成。");
  uploading = true;
  let success = 0;
  try {
    for (const [index, file] of Array.from(files).entries()) {
      try {
        if (file.size > 40 * 1024 * 1024) throw new Error("超过 40 MB，请拆分。");
        if (!/\.(pptx|pdf)$/i.test(file.name)) throw new Error("仅支持 PPTX / PDF。");
        toast(`正在本地导入 ${index + 1}/${files.length}：${file.name}`);
        const response = await fetch("/api/import", {method: "POST", headers: {"X-Study-Token": token, "Content-Type": "application/octet-stream", "X-Filename": encodeURIComponent(file.name)}, body: file});
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        success++;
      } catch (error) {toast(`${file.name}：${error.message}`);}
    }
    await refreshLibrary();
    if (state.view === "library") renderLibrary();
    if (success === files.length) toast(`已完成 ${success} 份课件导入；重复内容不会重复保存。`);
  } finally {uploading = false; document.querySelector("#file-input").value = "";}
}

function sourceButtons(pages) {
  return pages.slice(0, 15).map(page => `<button class="page-link" data-act="source-page" data-page="${page}">第 ${page} 页 ↗</button>`).join("");
}

async function openPage(number) {
  await saveNote();
  clearTimeout(visualTimer);
  if (!Number.isInteger(Number(number))) return toast('请输入有效的整数页码。');
  number = Math.max(1, Math.min(state.deck.page_count, Number(number)));
  const identifier = state.deck.id;
  const generation = ++state.generation;
  const page = await api(`/api/decks/${identifier}/pages/${number}`);
  if (generation !== state.generation || state.view !== "reader") return;
  state.page = page;
  state.dirty = false;
  state.term = page.terms[0] || null;
  renderReader();
  await api(`/api/decks/${identifier}/position`, {page: number});
  if (state.deck.id === identifier) state.deck.position = number;
}

function caseMarkup(term, expanded = false) {
  const example = term.case;
  if (!example) return "";
  return `<details class="concrete-case" ${expanded ? "open" : ""}><summary>${escape(term.chinese)}：${escape(example.title)}</summary><p class="case-label">为理解而自编的例子，不是课件原话或真题</p><h4>① 先看发生了什么</h4><p>${escape(example.scene)}</p><h4>② 一步步接回公式</h4><p>${escape(example.steps)}</p><h4>③ 这个例子不能说明什么</h4><p>${escape(example.caution)}</p><button class="subtle" data-act="practice-term" data-term="${escape(term.id)}">换个情境，检验是否会用 →</button></details>`;
}

function installPageExamples(terms) {
  const heading = state.page.title.toLowerCase();
  const text = state.page.text.toLowerCase();
  const score = term => Math.max(...term.aliases.map(alias => heading.includes(alias.toLowerCase()) ? 100 + alias.length : text.includes(alias.toLowerCase()) ? alias.length : 0));
  const relevant = terms.filter(term => term.case).sort((first, second) => score(second) - score(first)).slice(0, 2);
  if (!relevant.length) return;
  const section = document.createElement("section");
  section.className = "page-examples";
  section.setAttribute("aria-label", "本页形象例子");
  section.innerHTML = `<h3>先别背定义，先看一个例子</h3><p class="muted">按本页出现的术语匹配；不是对本页图表的解读。更多概念可点旁边的术语。</p>${relevant.map((term, index) => caseMarkup(term, index === 0)).join("")}`;
  document.querySelector("#plain-explanation h3").before(section);
}

function renderReader() {
  const page = state.page;
  const translation = page.translation;
  const terms = state.deck.terms.filter(term => page.terms.includes(term.id));
  const guide = terms.slice(0, 3).map(term => `<div class="reading-note"><strong>${escape(term.chinese)}</strong><br>${escape(term.plain)}<br><button class="subtle" data-act="term" data-term="${term.id}">看正式定义与易错点 →</button></div>`).join("");
  content.innerHTML = `<div class="toolbar"><input id="search" type="search" placeholder="搜本讲原文、中文或术语，如 外键 / BCNF / 事务" aria-label="搜索课件"><button class="secondary" data-act="search">搜索</button><button class="secondary" data-act="download">下载原课件 ↗</button><button class="secondary" data-act="practice-page">本讲进阶练习</button></div><div id="search-results"></div>
  <div class="reader-grid"><aside class="toc" aria-label="课件页码">${state.deck.slides.map(slide => `<button data-act="page" data-page="${slide.number}" class="${slide.number === page.number ? "active" : ""}"><span>${String(slide.number).padStart(2, "0")}</span><span>${slide.starred ? "★ " : ""}${escape(slide.title)}</span></button>`).join("")}</aside>
  <section class="slide-body"><div class="slide-header"><div><span class="page-tag">${escape(shortTitle(state.deck.filename))} / ${String(page.number).padStart(2,"0")} OF ${state.deck.page_count}</span><h2>${escape(page.title)}</h2></div><div class="spacer"></div><button class="secondary" data-act="bookmark" aria-label="切换书签">${page.annotation.starred ? "★" : "☆"}</button></div>
  <div class="row reader-navigation"><button class="subtle" data-act="previous" ${page.number === 1 ? "disabled" : ""}>← 上一页</button><span class="muted">${page.number} / ${state.deck.page_count} · 两侧同步翻页</span><button class="subtle" data-act="next" ${page.number === state.deck.page_count ? "disabled" : ""}>下一页 →</button><div class="reader-layout-controls" role="group" aria-label="中英对照布局"><button class="secondary" data-act="reader-layout" data-layout="parallel">左右对照</button><button class="secondary" data-act="reader-layout" data-layout="stacked">上下阅读</button></div></div>
  ${page.warnings.map(warning => `<div class="notice">${escape(warning)}</div>`).join("")}
  ${/Topic 9 /.test(state.deck.filename) && [20,21,22,23,24,25,26,27,28,29,30,37,40,41].includes(page.number) ? '<div class="notice">本讲第 20–25 页把 C 当违约预算，第 26 页开始切换为惩罚系数（第 37 页又出现预算写法）。大预算更宽容，大罚率更严格；请按当前公式判断，不能照搬方向。</div>' : ""}
  <div class="bilingual"><div class="column"><div class="column-label">EN · 原文 / 抽取排版</div><div class="original" id="original">${page.html || '<p>本页未提取到文字，请查看原文件。</p>'}${page.pictures.map(picture => `<img src="${escape(picture.src)}" alt="${escape(picture.label)}" data-act="zoom" loading="lazy">`).join("")}</div>${page.notes ? `<details><summary>演讲者备注</summary>${paragraphs(page.notes)}</details>` : ""}<button class="secondary" data-act="selection">解释我选中的词</button></div>
  <div class="column chinese-column" lang="zh-CN" data-page="${page.number}" aria-label="第 ${page.number} 页中文"><div class="column-label">中文 · 同页对照 <span>第 ${page.number} / ${state.deck.page_count} 页</span></div><div class="translation"><section class="chinese-translation" aria-label="本页中文译文"><h3>本页中文译文</h3>${translation ? `${translation.title ? `<h4>${escape(translation.title)}</h4>` : ""}${paragraphs(translation.translation)}${(translation.warnings || []).map(warning => `<div class="notice">${escape(warning)}</div>`).join("")}<p class="origin">来源：${page.translation_origin === "existing-ai-reading" ? "已有 AI 译读；非逐句人工校对，请与左侧原文核对" : escape(page.translation_origin)}。</p>` : '<div class="no-translation"><strong>本页暂未生成完整译文</strong><p>本页中文仍待整理。下面的术语讲解是学习补充，不是这一页的完整翻译；不会自动调用付费 API。</p></div>'}</section><section class="plain-explanation" id="plain-explanation" aria-label="白话讲解与学习补充"><h3>白话讲解 · 学习补充</h3><p class="muted">这一栏帮助理解，不是课件逐句原话。</p>${translation?.explain ? paragraphs(translation.explain) : guide || '<p class="muted">本页暂无已整理的白话讲解。可以把页码和疑问发到当前 Codex 对话，继续一起拆解。</p>'}${translation?.check ? `<h4>停一下，想一想</h4>${paragraphs(translation.check)}` : ""}</section></div><button class="secondary" data-act="local-explain">看本页白话讲解 ↓</button></div></div>
  <section class="notes-section"><h3>✎ 我的理解与疑问 <span class="muted">切页时自动保存，也可手动保存</span></h3><textarea id="note" maxlength="15000" placeholder="试着用自己的话写一句：这个概念解决什么问题？">${escape(page.annotation.note)}</textarea><div class="row"><button class="secondary" data-act="save-note">保存笔记</button><button class="subtle" data-act="export">导出本讲笔记</button><span class="muted" id="note-status">已保存</span></div></section><div id="ai-result"></div></section>
  <aside class="context"><div class="context-card"><span class="eyebrow">CLICK TO UNDERSTAND</span><h3>本页术语</h3><p class="muted">点击原文绿色词，或选下面的词。词典释义属于补充知识。</p>${terms.map(term => `<button class="chip" data-act="term" data-term="${term.id}">${escape(term.chinese)}</button>`).join("") || '<p class="muted">本页暂无已收录术语</p>'}${page.candidates.length ? `<details><summary>待识别缩写（未经确认）</summary>${escape(page.candidates.join(" · "))}</details>` : ""}</div><div class="context-card" id="term-detail"></div><div class="context-card"><h3>带着问题读</h3><p>这页在解决什么问题？<br>公式各个符号是谁？<br>换个数字我会不会算？</p><p class="muted">本地译文、术语和练习不需要 API。还有疑问可记在笔记中，再把课件名称、页码和问题发到当前 Codex 对话；网页本身不会自动回答任意问题。</p></div></aside></div>`;
  const origin = document.querySelector(".chinese-translation .origin");
  if (origin && page.translation_origin === "codex-local-translation") origin.textContent = "来源：本地整理的逐页中文译文；公式、图表请与左侧原页核对。译注是单独补充。";
  installDatabaseReader();
  highlightTerms();
  installOriginalViewer();
  renderTermDetail(state.term);
  document.querySelector("#note").oninput = () => {state.dirty = true; document.querySelector("#note-status").textContent = "有未保存修改";};
  document.querySelector("#search").onkeydown = task(async event => {if (event.key === "Enter") await search();});
}

function installOriginalViewer() {
  const original = document.querySelector('#original');
  const column = original.closest('.column');
  column.classList.add('original-column');
  column.dataset.page = state.page.number;
  column.setAttribute('aria-label', `第 ${state.page.number} 页原文`);
  const english = /DSC5003[_-]\d+/.test(state.deck.filename);
  column.querySelector('.column-label').textContent = `${english ? 'EN · 英文原页' : '原文 · 原始页面'} · 第 ${state.page.number} / ${state.deck.page_count} 页`;
  document.querySelector('.bilingual').classList.add('original-bilingual');
  document.querySelector('.reader-grid').classList.add('original-reader-grid');
  applyReaderLayout(localStorage.getItem('study-reader-layout'));
  const termHelp = document.querySelector('.context-card .muted');
  if (termHelp) termHelp.textContent = '点击下面的词；或展开“辅助抽取文字”后点击绿色术语。原页图像暂不支持直接划词。词典释义属于补充知识。';
  const details = document.createElement('details');
  details.className = 'extracted-details';
  const summary = document.createElement('summary');
  summary.textContent = '辅助抽取文字（可选词、点击术语；不代表原版排版）';
  const selection = column.querySelector('[data-act="selection"]');
  original.before(details);
  details.append(summary, original);
  if (selection) details.append(selection);
  const viewer = document.createElement('div');
  viewer.id = 'visual-viewer';
  viewer.innerHTML = '<div class="visual-loading">正在读取原页预览状态…</div>';
  column.querySelector('.column-label').after(viewer);
  visualZoom = 100;
  loadVisual().catch(error => toast(error.message));
}

function applyReaderLayout(layout) {
  const selected = layout === 'stacked' ? 'stacked' : 'parallel';
  document.querySelector('.original-bilingual').classList.toggle('stacked-reading', selected === 'stacked');
  document.querySelectorAll('[data-act="reader-layout"]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.layout === selected)));
}

async function loadVisual(build = false) {
  clearTimeout(visualTimer);
  const identifier = state.deck.id;
  const number = state.page.number;
  const generation = state.generation;
  const status = await api(`/api/decks/${identifier}/visual`, build ? {} : undefined);
  if (generation !== state.generation || state.view !== 'reader') return;
  const target = document.querySelector('#visual-viewer');
  if (!target) return;
  if (status.status === 'ready') {
    for (const button of document.querySelectorAll('.toc [data-page]')) {
      if (button.querySelector('.page-thumbnail')) continue;
      const image = document.createElement('img');
      image.className = 'page-thumbnail';
      image.loading = 'lazy';
      image.alt = `第 ${button.dataset.page} 页缩略图`;
      image.src = `/preview/${identifier}/${button.dataset.page}/thumb`;
      button.prepend(image);
    }
    const response = await fetch(`/api/decks/${identifier}/visual/${number}`, {headers: {'X-Study-Token': token}});
    if (!response.ok) throw new Error('原页加载失败，请重试。');
    const blob = await response.blob();
    if (generation !== state.generation || state.view !== 'reader') return;
    if (visualImageURL) URL.revokeObjectURL(visualImageURL);
    visualImageURL = URL.createObjectURL(blob);
    target.innerHTML = `<div class="pdf-toolbar"><span class="pdf-page">第 ${number} / ${state.deck.page_count} 页</span><span class="spacer"></span><button class="subtle" data-act="visual-minus" aria-label="缩小">−</button><span id="visual-scale">100%</span><button class="subtle" data-act="visual-plus" aria-label="放大">＋</button><button class="subtle" data-act="visual-fit">适宽</button><button class="subtle" data-act="visual-full">大图 ↗</button></div><div class="original-viewport"><img class="original-page-image" id="original-page-image" src="${visualImageURL}" alt="${escape(state.deck.filename)} 原布局第 ${number} 页" data-act="visual-full"></div><div class="pdf-footer"><button class="subtle" data-act="previous" ${number === 1 ? 'disabled' : ''}>←</button><label>跳页 <input id="visual-page-input" type="number" min="1" max="${state.deck.page_count}" value="${number}" aria-label="原页跳转"></label><button class="subtle" data-act="visual-jump">前往</button><button class="subtle" data-act="next" ${number === state.deck.page_count ? 'disabled' : ''}>→</button><span class="spacer"></span><button class="subtle" data-act="visual-pdf">下载 PDF</button></div><p class="visual-caption">${escape(status.renderer)}。保留布局预览，非逐页人工校对；缩放或点击大图核对。右侧讲解与页码同步，静态页中的术语请使用下方辅助文字或术语卡。</p>`;
    document.querySelector('#visual-page-input').onkeydown = task(async event => {if (event.key === 'Enter') await openPage(event.target.value);});
  } else if (status.status === 'building') {
    target.innerHTML = '<div class="visual-loading"><strong>正在本地生成整份课件的原页…</strong><p>首次转换可能需要几十秒至几分钟；不上传课件。你仍可使用下方辅助文字。完成后自动显示。</p></div>';
    visualTimer = setTimeout(() => loadVisual().catch(error => toast(error.message)), 1500);
  } else {
    target.innerHTML = `<div class="visual-loading"><strong>${status.status === 'failed' ? '原页生成暂未成功' : '此课件还没有原页预览'}</strong><p>${escape(status.error || '点击后在本机把 PPT 转为保留布局的逐页预览；不重排成文章，不上传外部网站。')}</p><button data-act="visual-build">${status.status === 'failed' ? '重新生成原页' : '生成原页阅读视图'}</button><p class="muted">若预览字体或复杂对象不一致，可在 WPS / PowerPoint 导出 PDF 后导入，使用 PDF 原页阅读。</p></div>`;
  }
}

function setVisualZoom(value) {
  visualZoom = Math.max(50, Math.min(300, value));
  const image = document.querySelector('#original-page-image');
  if (!image) return;
  image.width = Math.round(image.closest('.original-viewport').clientWidth * visualZoom / 100);
  image.classList.toggle('zoomed', visualZoom !== 100);
  document.querySelector('#visual-scale').textContent = visualZoom + '%';
}

function highlightTerms() {
  const root = document.querySelector("#original");
  const aliasMap = [];
  for (const term of state.deck.terms) for (const alias of term.aliases) if (alias.length > 1) aliasMap.push({alias, id: term.id});
  aliasMap.sort((first, second) => second.alias.length - first.alias.length);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: node => node.parentElement.closest("math,button,script,style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const regEscape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(aliasMap.map(item => /[a-z]/i.test(item.alias) ? `(?<![a-z0-9])${regEscape(item.alias)}(?![a-z0-9])` : regEscape(item.alias)).join("|"), "gi");
  if (!aliasMap.length) return;
  for (const node of nodes) {
    const text = node.textContent;
    const fragment = document.createDocumentFragment();
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      const entry = aliasMap.find(item => item.alias.toLowerCase() === match[0].toLowerCase());
      if (!entry) continue;
      fragment.append(document.createTextNode(text.slice(last, match.index)));
      const button = document.createElement("button");
      button.className = "term-link";
      button.dataset.act = "term";
      button.dataset.term = entry.id;
      button.textContent = match[0];
      fragment.append(button);
      last = match.index + match[0].length;
    }
    if (last) {fragment.append(document.createTextNode(text.slice(last))); node.replaceWith(fragment);}
  }
}

function renderTermDetail(identifier) {
  const term = state.deck.terms.find(entry => entry.id === identifier);
  const target = document.querySelector("#term-detail");
  if (!target) return;
  if (!term) {target.innerHTML = '<p class="muted">点击一个术语，解释会出现在这里。</p>'; return;}
  state.term = term.id;
  target.innerHTML = `<span class="eyebrow">先理解，再记忆</span><h3>${escape(term.chinese)}</h3><p class="english">${escape(term.name)}</p><h4>① 一句话讲人话</h4><p>${escape(term.plain)}</p><h4>② 正式定义</h4><p>${escape(term.definition)}</p><h4>③ 别踩这个坑</h4><p>${escape(term.trap)}</p><h4>④ 出现在哪些页</h4><div>${sourceButtons(term.pages)}</div><p class="muted">页码验证术语出现，不表示释义逐字引自该页；可点击核对上下文。</p><button class="secondary" data-act="practice-term" data-term="${term.id}">检验我是否理解 →</button>`;
  const definition = target.querySelectorAll("h4")[1];
  if (term.case && definition) definition.insertAdjacentHTML("beforebegin", caseMarkup(term, true));
}

async function search() {
  const query = document.querySelector("#search").value.trim();
  if (!query) return;
  const identifier = state.deck.id;
  const results = await api(`/api/decks/${identifier}/search?q=${encodeURIComponent(query)}`);
  if (state.view !== "reader" || state.deck.id !== identifier) return;
  document.querySelector("#search-results").innerHTML = `<div class="search-results"><div class="row"><strong>找到 ${results.length} 页</strong><div class="spacer"></div><button class="subtle" data-act="close-search">关闭</button></div>${results.map(result => `<button data-act="page" data-page="${result.page}">第 ${result.page} 页 · ${escape(result.title)}<small>${result.original_match ? "原文或术语别名匹配" : "已有中文译读匹配"} · ${escape(result.quote.slice(0,130))}</small></button>`).join("") || '<p class="muted">没有匹配。可换英文、中文专业名称，图片文字不在搜索范围内。</p>'}</div>`;
}

function renderTerms(query = "") {
  const terms = state.deck.terms.filter(term => `${term.name} ${term.chinese} ${term.definition}`.toLowerCase().includes(query.toLowerCase()));
  content.innerHTML = `<div class="section-head"><div><h2>认识词，更要认识它的用途。</h2><p>当前课件识别 ${state.deck.terms.length} 个已收录概念；本地词典并非任意学科的全自动理解模型。</p></div></div><div class="toolbar"><input id="term-search" type="search" placeholder="搜术语，例如 概率 / ridge / SVM" value="${escape(query)}"><button class="secondary" data-act="filter-terms">筛选</button></div><div class="term-grid">${terms.map(term => `<article class="term-card"><span class="eyebrow">${escape(term.name)}</span><h3>${escape(term.chinese)}</h3><p class="plain">${escape(term.plain)}</p><h4>正式定义</h4><p>${escape(term.definition)}</p><h4>易错提醒</h4><p>${escape(term.trap)}</p><div>${sourceButtons(term.pages)}</div><button class="subtle" data-act="practice-term" data-term="${term.id}">练一下 →</button></article>`).join("") || '<div class="empty">暂无匹配，可回到原文选词或使用 AI 提问。</div>'}</div>`;
  document.querySelectorAll(".term-card").forEach((card, index) => {
    if (terms[index].case) card.querySelector("h4").insertAdjacentHTML("beforebegin", caseMarkup(terms[index], false));
  });
  document.querySelector("#term-search").onkeydown = event => {if (event.key === "Enter") renderTerms(event.target.value);};
}

async function startPractice(options = {}) {
  const identifier = state.deck.id;
  const generation = state.generation;
  const questions = await api(deckPath("/questions") + (options.term ? `?term_id=${encodeURIComponent(options.term)}` : ""));
  if (generation !== state.generation || state.view !== "practice" || state.deck.id !== identifier) return;
  const advanced = questions.filter(question => question.level !== "热身");
  state.questions = options.question ? questions.filter(question => question.id === options.question) : advanced.length ? advanced : questions;
  state.difficulty = options.question ? "all" : advanced.length ? "advanced" : "warm";
  state.quizIndex = 0;
  resetQuestion();
  renderQuiz();
}

function resetQuestion() {state.selected = null; state.result = null; state.attempt = crypto.randomUUID();}

function assignmentMarkup() {
  const assignment = state.deck.assignment;
  if (!assignment) return "";
  return `<section class="context-card"><h2>${escape(assignment.course)} ${escape(assignment.label)} · 逐题讲解</h2><p>${escape(assignment.notice)}</p>${assignment.guides.map(guide => `<details><summary>${escape(guide.title)}</summary><h4>题目要做什么</h4><p>${escape(guide.task)}</p><h4>先用生活例子理解</h4><p>${escape(guide.scene)}</p><h4>正式解题步骤</h4><ol>${guide.steps.map(step => `<li>${escape(step)}</li>`).join("")}</ol><p class="notice info">易错提醒：${escape(guide.caution)}</p><div>${sourceButtons(guide.pages)}</div><button class="secondary" data-act="practice-term" data-term="assignment:${escape(guide.id)}">练这一题的要点 →</button></details>`).join("")}</section>`;
}

function renderQuiz() {
  const question = state.questions[state.quizIndex];
  if (!question) {content.innerHTML = '<div class="empty"><h2>当前范围暂无对应练习</h2><p>题库按课件中实际出现的概念匹配，不用无关题目凑数。</p><button data-act="all-practice">查看本讲全部练习</button></div>'; return;}
  const result = state.result;
  const progress = Math.ceil(((state.quizIndex + 1) / state.questions.length) * 4) * 25;
  content.innerHTML = `<div class="toolbar"><span class="muted">${escape(shortTitle(state.deck.filename))}</span><span class="spacer"></span><select id="difficulty" aria-label="筛选练习难度"><option value="all">计算与应用优先 · 全部</option><option value="advanced">只做计算 / 应用 / 辨析 / 综合</option><option value="warm">只做术语热身</option></select><button class="secondary" data-act="all-practice">重选本讲范围</button></div><div class="quiz-layout"><section class="quiz"><div class="row"><span class="eyebrow">THINK BEFORE YOU REVEAL</span><span class="spacer"></span><span class="muted">${state.quizIndex + 1} / ${state.questions.length}</span></div><div class="quiz-progress" data-progress="${progress}"><span></span></div><span class="chip">${escape(question.level)}</span><span class="muted">${escape(question.kind)}</span><h2>${escape(question.prompt)}</h2>${question.response_type === "numeric" ? `<label for="numeric" class="muted">填数值，概率用小数；允许误差 0.001</label><br><input id="numeric" class="numeric-input" inputmode="decimal" placeholder="你的答案" value="${escape(state.selected ?? "")}" ${result ? "disabled" : ""}>` : `<div class="options">${question.options.map((option, index) => `<button class="option ${state.selected === index ? "selected" : ""} ${result && result.answer === index ? "correct" : ""} ${result && state.selected === index && !result.correct ? "wrong" : ""}" data-act="option" data-value="${index}" ${result ? "disabled" : ""}><b>${"ABCD"[index]}</b><span>${escape(option)}</span></button>`).join("")}</div>`}<div class="row"><button data-act="submit" id="submit-answer" ${result ? "disabled" : ""}>提交答案</button><button class="subtle" data-act="hint">给我一个提示</button><span class="spacer"></span><button class="secondary" data-act="next-question">${state.quizIndex + 1 === state.questions.length ? "回到第一题 ↻" : "下一题 →"}</button></div><div id="hint"></div>${result ? `<div class="feedback ${result.correct ? "" : "wrong"}"><strong>${result.correct ? "✓ 答对了，再看看理由是否一致" : "还差一步，我们拆开来看"}</strong><p>正确答案：${question.response_type === "numeric" ? escape(result.answer) : "ABCD"[result.answer]}</p>${paragraphs(result.explanation)}<p class="muted">${result.correct ? "这道题最新作答正确；不等同于整章掌握。" : "已保存到本机错题本；后续同题答对会移出待复练列表。"}</p><strong>回到课件核对概念</strong><div>${sourceButtons(result.pages)}</div></div>` : '<p class="muted">先动笔列过程再选答案。只选择选项不会记录成绩，提交后才揭晓。</p>'}</section><aside class="quiz-aside"><div class="context-card"><span class="eyebrow">不把“听懂”当作“会做”</span><h3>四种练法</h3><ol><li>计算：代数值，分清分子分母。</li><li>应用：换个情境，判断该用什么。</li><li>辨析：找出看似合理的错误。</li><li>综合：比较方法、假设与代价。</li></ol><p>这些是基于课件概念的自编练习，不是老师真题。真实考试形式、重点和难度尚未核实。</p><p>数值题只判最终数值，不能替代对推导、证明和文字论述的批改。</p></div></aside></div>`;
  content.insertAdjacentHTML("afterbegin", assignmentMarkup());
  if (question.response_type === "numeric") document.querySelector("#numeric").oninput = event => state.selected = event.target.value;
  document.querySelector("#difficulty").value = state.difficulty || "all";
  document.querySelector("#difficulty").onchange = task(async event => {
    const difficulty = event.target.value;
    state.difficulty = difficulty;
    const questions = await api(deckPath("/questions"));
    if (state.view !== "practice") return;
    state.questions = questions.filter(entry => difficulty === "all" || (difficulty === "warm" ? entry.level === "热身" : entry.level !== "热身"));
    state.quizIndex = 0; resetQuestion(); renderQuiz();
    const select = document.querySelector("#difficulty");
    if (select) select.value = difficulty;
  });
}

async function submitAnswer() {
  if (state.result) return;
  if (state.selected === null || state.selected === "") return toast("先选一个答案，或填写计算结果。");
  const question = state.questions[state.quizIndex];
  const identifier = state.deck.id;
  const attempt = state.attempt;
  const button = document.querySelector("#submit-answer");
  button.disabled = true;
  try {
    const result = await api(`/api/decks/${identifier}/answer`, {question_id: question.id, selected: state.selected, attempt_id: attempt});
    if (state.view === "practice" && state.deck.id === identifier && state.attempt === attempt) {state.result = result; renderQuiz();}
  } finally {if (button.isConnected && !state.result) button.disabled = false;}
}

function renderMistakes(mistakes) {
  content.innerHTML = `<div class="section-head"><div><h2>错过的地方，是下一步的入口。</h2><p>只收录你真实提交的错题。同题后续答对后从待复练列表移出，原始答题记录仍保留。</p></div><span class="chip">${mistakes.length} 道待复练</span></div>${mistakes.length ? mistakes.map(mistake => `<article class="mistake-card"><div><h3>${escape(shortTitle(mistake.filename))} · ${escape(mistake.term)}</h3><p>上次作答 ${escape(new Date(mistake.created).toLocaleString())} · ${escape(mistake.question_id.slice(0,8))}</p></div><span class="spacer"></span><button data-act="retry" data-id="${mistake.deck_id}" data-question="${mistake.question_id}">再挑战一次 ↗</button></article>`).join("") : '<div class="empty"><h2>目前没有待复练错题</h2><p>这不代表已经掌握，也可能只是还没做题。先从计算与应用题开始吧。</p><button data-act="all-practice">去练习 →</button></div>'}`;
}

function renderSettings(settings) {
  content.innerHTML = `<section class="settings"><span class="eyebrow">OPTIONAL · MANUAL CONSENT ONLY</span><h2>让 AI 帮你把这页讲明白</h2><p class="muted">本地课件、术语卡、题库和笔记无需 API。完整翻译和自由提问需要你自己的 API 凭证；没有配置时不会伪装成已经调用 AI。</p><div class="notice ${settings.configured ? "info" : ""}">${settings.configured ? `已配置模型：${escape(settings.model)}；尚未验证权限与实际效果。` : "当前为本地词典模式，未连接 AI。"}<br>密钥只保存在服务进程内存，服务关闭或重启后清除。</div><form id="settings-form"><label for="api-key">OpenAI API Key<input id="api-key" type="password" autocomplete="off" placeholder="只在你自己的本机输入" maxlength="500" required></label><label for="model">你有权限访问、支持结构化文本输出的模型名称<input id="model" placeholder="按你的 API 账户实际权限填写" value="${escape(settings.model || "")}" maxlength="100" required></label><div class="row"><button type="submit">仅保存到内存</button><button type="button" class="secondary" data-act="clear-ai">清除密钥</button></div></form><h3>数据发送边界</h3><ul><li>导入和切页不会自动发送 AI 请求。</li><li>点击 AI 功能时会再次确认，发送当前页正文与你输入的问题；不发送整份文件、笔记或图片。</li><li>第三方 API 可能产生费用。这里不会借用 Codex 登录态或会话额度。</li><li>原文引用校验只证明“这段话在本页出现”，不是事实已被独立查证。</li><li>AI 输出可能出错；涉及图表、证明、公式与 SVM 参数约定，请核对原课件。</li></ul></section>`;
  document.querySelector("#settings-form").onsubmit = task(async event => {
    event.preventDefault();
    const key = document.querySelector("#api-key").value;
    const model = document.querySelector("#model").value.trim();
    document.querySelector("#api-key").value = "";
    const result = await api("/api/settings", {key, model});
    renderSettings(result);
    toast("已保存到内存；尚未发送测试请求，也未验证模型权限。");
  });
}

async function aiAction(action, question = "") {
  const settings = await api("/api/settings");
  if (!settings.configured) {toast("需要先配置 API，当前本地功能仍可使用。"); return navigate("settings");}
  if (!state.page) return;
  if (!confirm("将向 OpenAI API 发送【当前页抽取的正文】和你输入的问题（不含图片），可能产生 API 费用。是否继续？")) return;
  const identifier = state.deck.id;
  const number = state.page.number;
  const generation = state.generation;
  toast("AI 正在处理当前页，可能需要一会儿；本地功能仍可使用。");
  const result = await api(`/api/decks/${identifier}/ai`, {page: number, action, question, consent: true});
  if (state.view !== "reader" || state.deck.id !== identifier || state.page?.number !== number || generation !== state.generation) return toast("AI 已处理完成；若是翻译，已保存到对应课件页。请回到该页查看。");
  if (action === "translate") {await openPage(number); toast("译文已保存；请对照原文检查。原有译读可能已被替换。"); return;}
  const target = document.querySelector("#ai-result");
  target.innerHTML = `<section class="context-card"><span class="eyebrow">AI 输出 · ${escape(result.model)} · 第 ${number} 页</span><h3>拆开来理解</h3>${paragraphs(result.answer)}${result.terms.map(term => `<h4>${escape(term.name)}</h4>${paragraphs(term.definition)}<blockquote class="source-quote">${escape(term.quote)}</blockquote><span class="muted">${term.quote_verified ? "引用文字在本页找到；未作独立事实验证" : "本页未验证到原文引用；按补充解释审慎阅读"}</span>`).join("")}${result.warnings.map(warning => `<div class="notice">${escape(warning)}</div>`).join("")}<p class="muted">${escape(result.evidence_boundary)}</p></section>`;
  target.scrollIntoView({behavior: "smooth", block: "start"});
}

async function download(path, filename) {
  const response = await fetch(path, {headers: {"X-Study-Token": token}});
  if (!response.ok) throw new Error("下载失败，请重试。");
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

content.addEventListener("click", task(async event => {
  const button = event.target.closest("[data-act]");
  if (!button || button.disabled) return;
  const action = button.dataset.act;
  if (action === 'visual-build') return loadVisual(true);
  if (action === 'visual-plus') return setVisualZoom(visualZoom + 25);
  if (action === 'visual-minus') return setVisualZoom(visualZoom - 25);
  if (action === 'visual-fit') return setVisualZoom(100);
  if (action === 'visual-jump') return openPage(document.querySelector('#visual-page-input').value);
  if (action === 'visual-pdf') return download(deckPath('/visual/pdf'), state.deck.filename.replace(/\.[^.]+$/, '') + '原布局.pdf');
  if (action === 'visual-full') {
    if (!visualImageURL) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'original-dialog';
    const close = document.createElement('button'); close.textContent = `第 ${state.page.number} 页 · 关闭 ×`; close.onclick = () => dialog.close();
    const image = document.createElement('img'); image.src = visualImageURL; image.alt = `课件原布局第 ${state.page.number} 页`;
    dialog.append(close, image); document.body.append(dialog); dialog.onclose = () => dialog.remove(); dialog.showModal();
    return;
  }
  if (await databaseAction(button)) return;
  if (action === "read" || action === "practice-deck") {await chooseDeck(button.dataset.id); return navigate(action === "read" ? "reader" : "practice");}
  if (action === "resume") return navigate("reader");
  if (action === "archive") {
    if (!confirm("从课件库归档此课件？导入副本、笔记和答题记录保留；重导同一文件可恢复。原文件不受影响。")) return;
    await api(`/api/decks/${button.dataset.id}/archive`, {});
    if (state.deck?.id === button.dataset.id) state.deck = null;
    return navigate("library");
  }
  if (action === "page") return openPage(button.dataset.page);
  if (action === "source-page") return navigate("reader", {page: Number(button.dataset.page)});
  if (action === "previous") return openPage(state.page.number - 1);
  if (action === "next") return openPage(state.page.number + 1);
  if (action === "term") {renderTermDetail(button.dataset.term); if (window.innerWidth < 1250) document.querySelector("#term-detail").scrollIntoView({behavior: "smooth", block: "center"});}
  if (action === "practice-term") return navigate("practice", {term: button.dataset.term});
  if (action === "practice-page" || action === "all-practice") return navigate("practice");
  if (action === "search") return search();
  if (action === "close-search") document.querySelector("#search-results").innerHTML = "";
  if (action === "save-note") {await saveNote(); document.querySelector("#note-status").textContent = "已保存"; return toast("笔记已保存到本机。");}
  if (action === "bookmark") {
    const note = document.querySelector("#note").value;
    const starred = !state.page.annotation.starred;
    await api(deckPath("/annotation"), {page: state.page.number, note, starred});
    state.page.annotation = {note, starred}; state.dirty = false;
    state.deck.slides.find(slide => slide.number === state.page.number).starred = starred;
    button.textContent = starred ? "★" : "☆";
    toast(starred ? "已加书签。" : "已取消书签。");
  }
  if (action === "download") return download(deckPath("/source"), state.deck.filename);
  if (action === "export") {await saveNote(); return download(deckPath("/notes/export"), "我的课件笔记.md");}
  if (action === "filter-terms") renderTerms(document.querySelector("#term-search").value);
  if (action === "option") {state.selected = Number(button.dataset.value); renderQuiz();}
  if (action === "submit") return submitAnswer();
  if (action === "hint") document.querySelector("#hint").innerHTML = `<div class="notice info">提示：${escape(state.questions[state.quizIndex].hint)}</div>`;
  if (action === "next-question") {state.quizIndex = (state.quizIndex + 1) % state.questions.length; resetQuestion(); renderQuiz();}
  if (action === "retry") {await chooseDeck(button.dataset.id); return navigate("practice", {question: button.dataset.question});}
  if (action === "clear-ai") {const settings = await api("/api/settings", {key: "", model: ""}); renderSettings(settings); toast("AI 密钥已清除。");}
  if (action === "reader-layout") {
    localStorage.setItem('study-reader-layout', button.dataset.layout);
    return applyReaderLayout(button.dataset.layout);
  }
  if (action === "local-explain") return document.querySelector('#plain-explanation').scrollIntoView({behavior: 'smooth', block: 'nearest'});
  if (action === "ai-translate") return aiAction("translate");
  if (action === "ai-explain") return aiAction("explain", "请面向文科背景讲解：先一句人话，再生活例子，再逐个解释公式符号，最后给一个不太简单的思考问题但先别揭晓答案。");
  if (action === "ai-ask") {const question = document.querySelector("#ai-question").value.trim(); if (!question) return toast("先写下你不理解的地方。"); return aiAction("ask", question);}
  if (action === "selection") {
    const selection = window.getSelection();
    const text = selection.toString().trim();
    if (!text || text.length > 180 || !document.querySelector("#original").contains(selection.anchorNode)) return toast("请先在左边原文里选中 1–180 字的术语或短句。");
    const known = state.deck.terms.find(term => term.aliases.some(alias => alias.toLowerCase() === text.toLowerCase()));
    if (known) renderTermDetail(known.id);
    else toast(`本地词典尚未收录“${text}”。可把这个词及页码发到当前 Codex 对话中继续解释；没有发起 API 调用。`);
  }
  if (action === "zoom") {
    const dialog = document.createElement("dialog");
    const close = document.createElement("button"); close.textContent = "关闭 ×"; close.onclick = () => dialog.close();
    const image = document.createElement("img"); image.src = button.src; image.alt = button.alt;
    dialog.append(close, image); document.body.append(dialog); dialog.onclose = () => dialog.remove(); dialog.showModal();
  }
}));

document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", task(() => navigate(button.dataset.view))));
document.querySelector(".brand").onclick = task(async event => {event.preventDefault(); await navigate("library");});
document.querySelector("#import-button").onclick = () => document.querySelector("#file-input").click();
document.querySelector("#file-input").onchange = task(event => upload(event.target.files));
document.querySelector("#deck-select").onchange = task(async event => {await chooseDeck(event.target.value); if (["reader", "terms", "practice"].includes(state.view)) await navigate(state.view);});
window.addEventListener("beforeunload", event => {if (state.dirty) {event.preventDefault(); event.returnValue = "";}});

(async () => {
  try {
    history.replaceState(null, "", "/");
    await refreshLibrary();
    const last = localStorage.getItem("study5003-last-deck");
    const initial = state.library.decks.find(deck => deck.id === last) || state.library.decks.find(deck => /Topic 3 /.test(deck.filename)) || state.library.decks[0];
    if (initial) await chooseDeck(initial.id);
    await navigate("library");
  } catch (error) {content.innerHTML = `<div class="empty">${escape(error.message)}<p>刷新页面需要使用桌面启动器的完整地址重新打开。</p></div>`;}
})();
