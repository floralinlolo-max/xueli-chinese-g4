'use strict';
// 四年級國語學力檢測題庫：讀 data/questions.json，篩選、勾選、看答案、列印，
// 勾好的題目可以帶到 Google 老師後台建立線上測驗（學生用座號作答，成績存在學校的試算表）。

// Google Apps Script 老師後台（學校網域的網址：瀏覽器同時登入好幾個 Google 帳號時也打得開）
const ADMIN_URL = 'https://script.google.com/a/macros/tcps.tn.edu.tw/s/AKfycbyS9QJxQF7dPHgnQeX1is3VtjqEeCN8hCdfTuOfIbguSrtXZZGgQx3vahv-6sW6WoZIKw/exec?page=admin';

const PAGE = 20;
const NO = ['', '①', '②', '③', '④'];
const $ = id => document.getElementById(id);

let DATA = { topics: [], passages: {}, questions: [] };
let byId = {}, tName = {}, tGroup = {}, shown = PAGE;
const selected = new Set(JSON.parse(localStorage.getItem('xl4-selected') || '[]'));
const opened = new Set();

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 文字標記：__底線__（題目裡「不是」「沒有」這類要特別注意的字）
const fmt = s => esc(s).replace(/__(.+?)__/g, '<u><b>$1</b></u>').replace(/\n/g, '<br>');
const plain = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/__/g, '');
const srcOf = q => `${q.year} 年第 ${q.no} 題`;
const ctxHtml = q => q.h ? q.h : q.c ? `<div class="ctx">${fmt(q.c)}</div>` : '';
const imgSrc = f => 'img/' + encodeURIComponent(f);

// ---------- 篩選 ----------
function filtered() {
  const yr = Number($('fYear').value), grp = $('fGroup').value, tp = $('fTopic').value, only = $('fOnly').checked;
  const words = $('fText').value.trim().split(/\s+/).filter(Boolean);
  return DATA.questions.filter(q => {
    if (yr && q.year !== yr) return false;
    if (grp && tGroup[q.t] !== grp) return false;
    if (tp && q.t !== tp) return false;
    if (only && !selected.has(q.id)) return false;
    if (words.length) {
      const P = q.p ? DATA.passages[q.p] : null;
      const hay = [q.s, ...q.o, q.c, plain(q.h), q.e, tName[q.t], P ? P.title + P.genre : '', srcOf(q)].map(plain).join(' ');
      if (!words.every(w => hay.includes(w))) return false;
    }
    return true;
  });
}
function fillTopics() {
  const grp = $('fGroup').value, prev = $('fTopic').value;
  $('fTopic').innerHTML = '<option value="">全部主題</option>' + ['語文知識', '閱讀理解'].filter(g => !grp || g === grp).map(g =>
    `<optgroup label="${g}">${DATA.topics.filter(t => t.g === g).map(t =>
      `<option value="${t.k}">${esc(t.name)}（${DATA.questions.filter(q => q.t === t.k).length}）</option>`).join('')}</optgroup>`).join('');
  if ([...$('fTopic').options].some(o => o.value === prev)) $('fTopic').value = prev;
}

// ---------- 畫面 ----------
function passageHtml(code) {
  const P = DATA.passages[code];
  const nums = DATA.questions.filter(x => x.p === code).map(x => x.no);
  return `<details class="passage" data-psg="${code}">
    <summary>閱讀文章〈${esc(P.title)}〉（${esc(P.genre)}・第 ${nums[0]}～${nums[nums.length - 1]} 題）— 點我展開</summary>
    ${P.imgs.map(f => `<img src="${imgSrc(f)}" alt="〈${esc(P.title)}〉原試卷文章頁面" loading="lazy">`).join('')}
  </details>`;
}
function cardHtml(q) {
  const isOpen = opened.has(q.id), on = selected.has(q.id);
  return `<article class="q${on ? ' sel' : ''}" data-id="${q.id}">
    <div class="q-head">
      <input type="checkbox" aria-label="勾選這題" ${on ? 'checked' : ''}>
      <span>${q.year} 年・第 ${q.no} 題</span>
      <span class="src">${q.year} 年學力檢測</span>
    </div>
    ${q.p ? passageHtml(q.p) : ''}
    ${ctxHtml(q)}
    <div class="stem">${fmt(q.s)}</div>
    <ol class="opts">${q.o.map((o, i) => `<li class="${isOpen && q.a === i + 1 ? 'right' : ''}"><span class="no">${NO[i + 1]}</span>${fmt(o)}${isOpen && q.a === i + 1 ? '　✔' : ''}</li>`).join('')}</ol>
    <div class="tags">
      <span class="tag grp">${esc(tGroup[q.t])}</span>
      <span class="tag">${esc(tName[q.t])}</span>
    </div>
    <button type="button" class="ans-btn">${isOpen ? '收起答案' : '看答案'}</button>
    ${isOpen ? `<div class="ans"><b>答案：${NO[q.a]} ${fmt(q.o[q.a - 1])}</b>
      <div>${fmt(q.e)}</div><div class="note">答案依官方答案卷；解析為 AI 整理，僅供參考</div></div>` : ''}
  </article>`;
}
function render() {
  const list = filtered();
  $('count').textContent = list.length;
  $('list').innerHTML = list.length ? list.slice(0, shown).map(cardHtml).join('') : '<p class="empty">沒有符合條件的題目</p>';
  const rest = list.length - shown;
  $('more').hidden = rest <= 0;
  $('more').textContent = `顯示更多（還有 ${rest} 題）`;
  $('selCount').textContent = selected.size;
}
function saveSel() { localStorage.setItem('xl4-selected', JSON.stringify([...selected])); $('selCount').textContent = selected.size; }
const pickedQs = () => DATA.questions.filter(q => selected.has(q.id));   // 依年度、題號排好

// ---------- 列印 ----------
function printSelected() {
  const qs = pickedQs();
  if (!qs.length) { alert('請先勾選題目'); return; }
  const withAns = $('printAns').checked;
  const printed = new Set();
  let html = `<h1>國語練習卷</h1><div class="meta">班級：＿＿＿＿　座號：＿＿＿　姓名：＿＿＿＿＿＿　（共 ${qs.length} 題）</div>`;
  qs.forEach((q, i) => {
    if (q.p && !printed.has(q.p)) {
      printed.add(q.p);
      const P = DATA.passages[q.p];
      const nums = qs.map((x, j) => x.p === q.p ? j + 1 : 0).filter(Boolean);
      html += `<div class="pp"><b>請閱讀〈${esc(P.title)}〉，並回答第 ${nums[0]}${nums.length > 1 ? '～' + nums[nums.length - 1] : ''} 題：</b>
        ${P.imgs.map(f => `<img src="${imgSrc(f)}" alt="">`).join('')}</div>`;
    }
    html += `<div class="pq">（　）${i + 1}. ${ctxHtml(q)}${fmt(q.s)}
      <ol class="opts">${q.o.map((o, k) => `<li><span class="no">${NO[k + 1]}</span>${fmt(o)}</li>`).join('')}</ol></div>`;
  });
  if (withAns) {
    html += `<div class="key"><h1>參考答案</h1><table><tr><th>題號</th><th>答案</th><th>出處</th><th>解析</th></tr>
      ${qs.map((q, i) => `<tr><td>${i + 1}</td><td>${NO[q.a]}</td><td>${srcOf(q)}</td><td>${fmt(q.e)}</td></tr>`).join('')}</table></div>`;
  }
  $('printArea').innerHTML = html;
  const imgs = [...$('printArea').querySelectorAll('img')];
  Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))).then(() => window.print());
}

// ---------- 建立線上測驗：帶著勾選的題目打開 Google 老師後台 ----------
function openOnline() {
  const qs = pickedQs();
  if (!qs.length) { alert('請先勾選題目'); return; }
  if (qs.length > 60) { alert(`一份線上測驗最多 60 題，現在勾了 ${qs.length} 題，請減少一些。`); return; }
  window.open(ADMIN_URL + '&pick=' + qs.map(q => q.id).join(','), '_blank', 'noopener');
}

// ---------- 事件 ----------
function bind() {
  const reset = () => { shown = PAGE; render(); };
  $('fYear').addEventListener('change', reset);
  $('fGroup').addEventListener('change', () => { fillTopics(); reset(); });
  $('fTopic').addEventListener('change', reset);
  $('fOnly').addEventListener('change', reset);
  let t = null;
  $('fText').addEventListener('input', () => { clearTimeout(t); t = setTimeout(reset, 200); });
  $('more').addEventListener('click', () => { shown += PAGE; render(); });
  $('selAll').addEventListener('click', () => { filtered().forEach(q => selected.add(q.id)); saveSel(); render(); });
  $('selClear').addEventListener('click', () => {
    if (selected.size && !confirm(`要清除全部 ${selected.size} 題的勾選嗎？`)) return;
    selected.clear(); saveSel(); render();
  });
  $('randBtn').addEventListener('click', () => {
    const n = Math.max(1, Math.min(60, Math.floor(Number($('randN').value) || 0)));
    const pool = filtered().filter(q => !selected.has(q.id));
    if (!pool.length) { alert('符合條件的題目都已經勾選了。'); return; }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    pool.slice(0, n).forEach(q => selected.add(q.id));
    saveSel(); render();
    if (pool.length < n) alert(`符合條件、還沒勾選的題目只有 ${pool.length} 題，已經全部勾選。`);
  });
  $('printBtn').addEventListener('click', printSelected);
  $('onlineBtn').addEventListener('click', openOnline);
  $('adminLink').href = ADMIN_URL;
  $('list').addEventListener('click', e => {
    const card = e.target.closest('.q'); if (!card) return;
    const id = card.dataset.id;
    if (e.target.matches('input[type=checkbox]')) {
      e.target.checked ? selected.add(id) : selected.delete(id);
      card.classList.toggle('sel', e.target.checked); saveSel();
      if ($('fOnly').checked && !e.target.checked) render();
    } else if (e.target.matches('.ans-btn')) {
      opened.has(id) ? opened.delete(id) : opened.add(id);
      const passageOpen = card.querySelector('details.passage')?.open;
      card.outerHTML = cardHtml(byId[id]);
      if (passageOpen) document.querySelector(`.q[data-id="${id}"] details.passage`).open = true;
    }
  });
}

async function init() {
  DATA = await fetch('data/questions.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  DATA.questions.sort((a, b) => a.year - b.year || a.no - b.no);
  DATA.questions.forEach(q => { byId[q.id] = q; });
  DATA.topics.forEach(t => { tName[t.k] = t.name; tGroup[t.k] = t.g; });
  [...selected].forEach(id => { if (!byId[id]) selected.delete(id); });
  const years = [...new Set(DATA.questions.map(q => q.year))].sort((a, b) => b - a);
  $('fYear').insertAdjacentHTML('beforeend', years.map(y => `<option value="${y}">${y} 年</option>`).join(''));
  fillTopics();
  $('foot').textContent = `題目取自 110～115 年縣市學生學力檢測國語文四年級正式施測題本，共 ${DATA.questions.length} 題・更新於 ${DATA.exportedAt.replace(/-/g, '/')}｜答案依官方答案卷；主題分類與解析為 AI 整理，僅供參考`;
  bind(); render();
}
init().catch(err => { $('list').innerHTML = `<p class="empty">題庫載入失敗：${esc(err.message)}（要用網址打開，不能直接雙擊檔案）</p>`; });
