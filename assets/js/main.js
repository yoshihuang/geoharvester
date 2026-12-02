// 工作實績資料來自 assets/data/projects.js（window.PROJECTS_DATA），請以 admin.html 維護。
// 多國語言：文字翻譯在 assets/i18n/，切換邏輯在 assets/js/i18n.js。
const CAT_ORDER = ['大規模崩塌', '地質調查', '山坡地與集水區', '溫泉', '資訊系統'];
const ALL = '全部';
const t = (k, v) => window.i18n.t(k, v);
const lang = () => window.i18n.lang;

// 依年度（取區間最後一年）由新到舊排序；同年度維持資料檔順序
const yearKey = y => Math.max(...(String(y).match(/\d+/g) || ['0']).map(Number));
const PROJECTS = (window.PROJECTS_DATA || [])
  .map((p, i) => ({ ...p, _i: i }))
  .sort((a, b) => yearKey(b.year) - yearKey(a.year) || a._i - b._i);

const extraCats = [...new Set(PROJECTS.map(p => p.category))].filter(c => c && !CAT_ORDER.includes(c));
const CATS = [ALL, ...CAT_ORDER.filter(c => PROJECTS.some(p => p.category === c)), ...extraCats];

const PREVIEW = 12; // 「全部」分類預設顯示筆數
let expanded = false;
let currentCat = ALL;

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// 中文以民國年顯示；其他語言轉為西元年（例：104–110 → 2015–2021）
const fmtYear = y => (lang() === 'zh' ? y : String(y).replace(/\b\d{2,3}\b/g, n => (Number(n) < 1000 ? Number(n) + 1911 : n)));
// 翻譯欄位空白時顯示中文
const pick = (p, field) => (lang() !== 'zh' && p[`${field}_${lang()}`]) || p[field];
// 分類名稱：翻譯檔沒有時顯示原文（新增的分類）
const catLabel = c => { const k = `cat.${c}`; const s = t(k); return s === k ? esc(c) : s; };

function renderProjects() {
  const cat = currentCat;
  const tbody = document.getElementById('project-rows');
  const all = PROJECTS.filter(p => cat === ALL || p.category === cat);
  const limit = cat === ALL && !expanded;
  const rows = limit ? all.slice(0, PREVIEW) : all;
  const more = document.getElementById('project-more');
  more.hidden = !(cat === ALL && all.length > PREVIEW);
  more.textContent = expanded ? t('proj.less') : t('proj.more', { n: all.length });
  tbody.innerHTML = rows.map(p => {
    const tag = cat === ALL ? `<span class="cat">${catLabel(p.category)}</span>` : '';
    const st = p.status && p.status !== '已完成' ? `<span class="status">${esc(p.status)}</span>` : '';
    return `<tr><td>${esc(fmtYear(p.year))}</td><td>${tag}${esc(pick(p, 'name'))}${st}</td><td>${esc(pick(p, 'client'))}</td></tr>`;
  }).join('');
}

function renderFilters() {
  const box = document.querySelector('.filters');
  box.innerHTML = '';
  CATS.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(c === currentCat));
    b.innerHTML = catLabel(c);
    b.addEventListener('click', () => {
      currentCat = c;
      box.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      renderProjects();
    });
    box.appendChild(b);
  });
}

function initProjects() {
  document.getElementById('project-more').addEventListener('click', () => {
    expanded = !expanded;
    renderProjects();
  });
  renderFilters();
  renderProjects();
}

function initNav() {
  const btn = document.querySelector('.nav-toggle');
  const nav = document.getElementById('nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }));
}

function initForm() {
  const form = document.getElementById('contact-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const topic = form.elements.topic.selectedOptions[0].textContent;
    const subject = t('mail.subject', { topic, name: d.get('name') });
    const body = `${t('mail.name')}: ${d.get('name')}\n${t('mail.phone')}: ${d.get('phone') || ''}\n${t('mail.topic')}: ${topic}\n\n${d.get('message')}`;
    location.href = `mailto:yoshi.hml@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

function updateMap() {
  const map = document.getElementById('map');
  const u = new URL(map.src);
  const hl = window.i18n.langs[lang()].hl;
  if (u.searchParams.get('hl') !== hl) { u.searchParams.set('hl', hl); map.src = u.toString(); }
}

document.getElementById('year').textContent = new Date().getFullYear();
initProjects();
initNav();
initForm();
updateMap();

document.addEventListener('langchange', () => {
  renderFilters();
  renderProjects();
  updateMap();
});
