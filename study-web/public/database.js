"use strict";

const chapterNames = {1: "入门与 ER 建模", 2: "关系模型与 ER 转表", 3: "关系代数", 4: "SQL 查询", 5: "约束与触发器", 6: "函数依赖与规范化", 7: "数据库应用", 8: "复杂度与外存算法", 9: "存储与索引", 10: "查询执行与代价", 11: "并行、MapReduce 与 Spark", 12: "事务与并发控制"};
let guideData = null;
let guideChapter = 1;

function databaseChapter(filename) {
  const found = filename.match(/DSC5003[_-](\d+)/i);
  return found ? Number(found[1]) : 99;
}

function databaseTitle(filename) {
  const number = databaseChapter(filename);
  if (number !== 99) return `Topic ${number} · ${chapterNames[number] || "数据库课件"}`;
  if (filename.includes("原页合集")) return "原课件练习 · 61 页合集";
  if (filename.includes("小抄")) return "中文复习小抄 · 12 页";
  return filename.replace(/\.(pdf|pptx)$/i, "");
}

function inlineMarkdown(text) {
  return escape(text).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function markdown(text) {
  const blocks = String(text).split(/(```[\s\S]*?```)/g);
  return blocks.map(block => {
    if (block.startsWith("```")) {
      const code = block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "").trim();
      return `<pre class="sql-code"><code>${escape(code)}</code></pre>`;
    }
    return block.split(/\n\s*\n/).filter(part => part.trim()).map(part => {
      if (/^#{1,4}\s/.test(part)) return `<h4>${inlineMarkdown(part.replace(/^#{1,4}\s/, ""))}</h4>`;
      if (/^[-*]\s/m.test(part)) return `<ul>${part.split("\n").filter(line => line.trim()).map(line => `<li>${inlineMarkdown(line.replace(/^[-*]\s/, ""))}</li>`).join("")}</ul>`;
      return `<p>${inlineMarkdown(part).replace(/\n/g, "<br>")}</p>`;
    }).join("");
  }).join("");
}

function guideSourceButtons(section) {
  const deck = state.library.decks.find(entry => entry.filename === section.filename);
  if (!deck) return '<p class="muted">来源课件当前未在课件库中。</p>';
  return section.pages.map(number => `<button class="page-link" data-act="guide-source" data-id="${deck.id}" data-page="${number}">原 PDF 第 ${number} 页 ↗</button>`).join("");
}

function installDatabaseLibrary() {
  const hero = content.querySelector(".hero-copy");
  hero.innerHTML = `<span class="eyebrow">DSC5003 / DATABASE SYSTEMS</span><h2>数据库，不再像天书。<br><em>先看懂故事，再写对答案。</em></h2><p>左边看老师的原课件，右边读中文解读。用教务处、图书馆和转账的小故事，串起 SQL、索引和事务。</p><div class="row"><button data-act="resume">开始逐页阅读 ↗</button><button class="secondary" data-act="open-guide">先看中文总讲义</button></div>`;
  const paper = content.querySelector(".paper-stack");
  paper.innerHTML = '<b>DATABASE, MADE HUMAN</b><span class="paper-symbol">表 → 关系 → 理解</span><span></span><span></span>';
  const notice = content.querySelector(".notice.info");
  notice.innerHTML = '<strong>只属于 5003，不会混入 5001。</strong>12 章共 699 页已附逐页中文译稿，61 页练习合集按原页分格对应；12 页原中文资料不计新增翻译。<strong>译稿尚未完成全部逐句、图表和公式核校</strong>，图内文字有缺漏时会提示，不能把页覆盖当成全文翻译完成。原页保留，内置功能不用 API Key。';
  const heading = content.querySelector(".section-head p");
  if (heading) heading.textContent = "Topic 1 → 12 · 原课件 + 复习资料";
  const cards = [...content.querySelectorAll(".deck-card")];
  for (const [index, card] of cards.entries()) {
    const deck = state.library.decks[index];
    if (databaseChapter(deck.filename) === 99) {
      const practice = card.querySelector('[data-act="practice-deck"]');
      if (practice) {practice.dataset.act = "open-guide"; practice.textContent = "配套中文讲义";}
    }
  }
}

function installDatabaseReader() {
  const page = state.page;
  const guide = page.study_guide;
  const column = content.querySelector(".chinese-translation");
  if (!column) return;
  const label = column.closest(".column").querySelector(".column-label");
  if (label) label.textContent = `本页中英对照 · PDF 第 ${page.number} 页`;
  const aligned = page.aligned_translation;
  const translated = ['text_draft', 'original_chinese'].includes(aligned?.status);
  const translation = `<section class="page-translation" data-translation-page="${page.number}"><h3>① ${aligned?.status === 'original_chinese' ? '原中文资料' : '本页中文译稿'} · 第 ${page.number} 页</h3><p class="muted">${escape(aligned?.notice || '本页尚无中文译稿；不是用章节讲义代替翻译。')}</p>${translated ? aligned.pairs.map((pair, index) => `<article class="translation-pair"><span class="muted">${escape(pair.source || `对照 ${index + 1}`)}</span>${pair.deck_id && pair.page ? `<button class="page-link" data-act="guide-source" data-id="${escape(pair.deck_id)}" data-page="${Number(pair.page)}">查看对应原课件 ↗</button>` : ''}<div class="translation-english" lang="en">${escape(pair.english)}</div><div class="translation-chinese" lang="zh-CN">${escape(pair.chinese)}</div></article>`).join('') + (aligned.warnings || []).map(warning => `<p class="notice info">${escape(warning)}</p>`).join('') : `<p class="translation-pending">${aligned?.status === 'source_changed' ? '原文已变更：旧译文已隐藏，请重新核对。' : '待翻译：当前页尚无中文译稿。'}</p>`}</section>`;
  const explain = aligned?.explanation ? `<section class="page-explanation"><h3>② 本页大白话 · 补充解释，不是原文</h3><p>${escape(aligned.explanation)}</p></section>` : '';
  if (!guide) {
    column.innerHTML = `<div class="guide-origin"><strong>复习辅助资料</strong><p>原文件保留在左边。本页不冒充已完成的英文全文翻译。可打开“中文总讲义”按章节学习。</p></div><section id="plain-explanation"><h3>怎么用这一页</h3><p>中文小抄适合回顾，不代替原课件；练习合集保留原题图形，题目条件以原页为准。</p><button data-act="open-guide">打开中文总讲义 →</button></section>`;
    column.insertAdjacentHTML('afterbegin', translation + explain);
    return;
  }
  const terms = guide.terms;
  column.innerHTML = `<div class="guide-origin"><span class="eyebrow">READ THE ORIGINAL. UNDERSTAND IN CHINESE.</span><h3>${escape(guide.chapter_title)}</h3><p>${escape(guide.notice)}</p></div><section id="plain-explanation"><h3>先用一句人话抓住这一章</h3><p>${escape(guide.intro)}</p><div class="scene-note"><span>把它想成生活中的事</span><p>${escape(guide.scene)}</p></div>${terms.length ? `<h3>本页出现的概念，逐个拆开</h3>${terms.map(term => `<article class="page-concept"><h4><button class="term-link" data-act="term" data-term="${term.id}">${escape(term.chinese)}</button><small>${escape(term.name)}</small></h4><p>${escape(term.definition)}</p><details class="concrete-case"><summary>${escape(term.case.title)} · 点开看生活例子</summary><p>${escape(term.case.scene)}</p><p><strong>接回专业表达：</strong>${escape(term.case.steps)}</p><p class="muted">${escape(term.case.caution)}</p></details></article>`).join("")}` : '<p class="muted">本页可能是目录、图形或课堂安排；未识别到已收录的关键词，不根据图中文字抽取结果猜具体答案。</p>'}${guide.related.length ? `<h3>与这一页关联的中文讲义</h3><p class="muted">以下是页段主题讲解，不是本页逐句译文。扩展知识保留补充标注。</p>${guide.related.map((section, index) => `<details class="related-guide" ${index === 0 ? "open" : ""}><summary>${escape(section.id)} · ${escape(section.title)}</summary><div class="guide-body">${markdown(section.markdown)}</div><div class="guide-sources">${guideSourceButtons(section)}</div></details>`).join("")}` : '<p class="muted">这页没有已匹配的详细中文讲义，仍可点术语或阅读整章讲义，不把通用说明冒充本页内容。</p>'}<div class="reader-guide-actions"><button data-act="open-guide" data-chapter="${guide.chapter}">打开本章完整中文讲义</button><button class="secondary" data-act="all-practice">做本章计算 / 应用题 →</button></div></section>`;
  const existing = document.createElement('details');
  existing.className = 'chapter-supplement';
  const summary = document.createElement('summary');
  summary.textContent = '③ 术语与相关章节补充（不是本页译文）';
  existing.append(summary, ...Array.from(column.childNodes));
  existing.querySelectorAll('.related-guide[open]').forEach(note => note.removeAttribute('open'));
  column.replaceChildren(existing);
  column.insertAdjacentHTML('afterbegin', translation + explain);
}

async function loadGuide() {
  const generation = state.generation;
  guideData = await api("/api/guide");
  if (generation !== state.generation || state.view !== "guide") return;
  renderGuide();
}

function renderGuide(query = "") {
  const chapter = guideData.chapters.find(entry => entry.number === guideChapter) || guideData.chapters[0];
  const sections = guideData.sections.filter(section => section.chapter === chapter.number && `${section.title} ${section.markdown}`.toLowerCase().includes(query.toLowerCase()));
  content.innerHTML = `<div class="guide-header"><span class="eyebrow">THE CHINESE STUDY COMPANION</span><h2>从听得懂，到说得清，再到做得对。</h2><p>${escape(guideData.notice)}</p></div><div class="chapter-tabs" role="group" aria-label="选择中文讲义章节">${guideData.chapters.map(entry => `<button class="${entry.number === chapter.number ? "active" : "secondary"}" data-act="guide-chapter" data-chapter="${entry.number}">${String(entry.number).padStart(2, "0")} ${escape(chapterNames[entry.number])}</button>`).join("")}</div><section class="guide-chapter-intro"><span class="eyebrow">TOPIC ${chapter.number}</span><h2>${escape(chapter.title)}</h2><p>${escape(chapter.intro)}</p><div class="scene-note"><span>先建立一个画面</span><p>${escape(chapter.scene)}</p></div></section><div class="toolbar"><input type="search" id="guide-search" placeholder="在本章讲义里找：比如 NULL、无损、归并…" value="${escape(query)}"><button data-act="guide-search">查找</button><span class="muted">${sections.length} 节 · 可点页码回原课件</span></div><div class="guide-layout"><aside class="guide-toc">${sections.map(section => `<button data-act="guide-scroll" data-section="${section.id}">${escape(section.id)} ${escape(section.title)}</button>`).join("")}</aside><div class="guide-sections">${sections.map(section => `<article class="guide-section" id="guide-${section.id}"><span class="eyebrow">${escape(section.id)}</span><h3>${escape(section.title)}</h3><div class="guide-body">${markdown(section.markdown)}</div><div class="guide-sources"><span class="muted">核对依据：${escape(section.filename)}</span><div>${guideSourceButtons(section)}</div></div></article>`).join("") || '<div class="empty">本章没有匹配，试试更短的词，或切换章节。</div>'}</div></div>`;
  document.querySelector("#guide-search").onkeydown = event => {if (event.key === "Enter") renderGuide(event.target.value);};
}

async function databaseAction(button) {
  const action = button.dataset.act;
  if (action === "open-guide") {
    guideChapter = Number(button.dataset.chapter) || state.deck?.chapter || 1;
    await navigate("guide");
    return true;
  }
  if (action === "guide-chapter") {guideChapter = Number(button.dataset.chapter); renderGuide(); return true;}
  if (action === "guide-search") {renderGuide(document.querySelector("#guide-search").value); return true;}
  if (action === "guide-scroll") {document.getElementById(`guide-${button.dataset.section}`).scrollIntoView({behavior: "smooth", block: "start"}); return true;}
  if (action === "guide-source") {await chooseDeck(button.dataset.id); await navigate("reader", {page: Number(button.dataset.page)}); return true;}
  return false;
}
