// 多國語言切換
// - 中文文字直接寫在 index.html（data-i18n 標記的元素），作為預設語言。
// - 其他語言的翻譯放在 assets/i18n/<語言>.js。
// - 語言優先順序：網址 ?lang= → 上次選擇 → 瀏覽器語言 → 中文。
(() => {
  const LANGS = {
    zh: { label: '中文', html: 'zh-Hant-TW', hl: 'zh-TW' },
    en: { label: 'EN', html: 'en', hl: 'en' },
    ja: { label: '日本語', html: 'ja', hl: 'ja' },
  };
  const DEFAULT = 'zh';
  const STORE_KEY = 'geoharvester-lang';

  const I18N = window.I18N = window.I18N || {};
  // 只在 JS 裡用到的中文字串（頁面上的中文由 HTML 自動讀取）
  I18N.zh = Object.assign({
    'proj.more': '顯示全部 {n} 件',
    'proj.less': '收合',
    'cat.全部': '全部',
    'mail.subject': '【網站洽詢】{topic}－{name}',
    'mail.name': '姓名／單位',
    'mail.phone': '聯絡電話',
    'mail.topic': '洽詢項目',
  }, I18N.zh || {});

  function detect() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS[q]) return q;
    try { const s = localStorage.getItem(STORE_KEY); if (s && LANGS[s]) return s; } catch (e) {}
    for (const l of navigator.languages || [navigator.language || '']) {
      const c = String(l).toLowerCase();
      if (c.startsWith('zh')) return 'zh';
      if (c.startsWith('ja')) return 'ja';
      if (c.startsWith('en')) return 'en';
    }
    return DEFAULT;
  }

  // 記住 HTML 裡原本的中文，切回中文時還原
  function captureZh() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (!(k in I18N.zh)) I18N.zh[k] = el.innerHTML;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, k] = pair.split(':').map(s => s.trim());
        if (attr && k && !(k in I18N.zh)) I18N.zh[k] = el.getAttribute(attr) || '';
      });
    });
    const desc = document.querySelector('meta[name="description"]');
    if (!('meta.title' in I18N.zh)) I18N.zh['meta.title'] = document.title;
    if (desc && !('meta.desc' in I18N.zh)) I18N.zh['meta.desc'] = desc.content;
  }

  function t(key, vars) {
    const dict = I18N[api.lang] || {};
    let s = key in dict ? dict[key] : (I18N.zh[key] ?? key);
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, v) => (v in vars ? vars[v] : m));
    return s;
  }

  function loadFont(lang) {
    if (lang !== 'ja' || document.getElementById('font-ja')) return;
    const l = document.createElement('link');
    l.id = 'font-ja';
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;700&display=swap';
    document.head.appendChild(l);
  }

  function apply() {
    const lang = api.lang;
    document.documentElement.lang = LANGS[lang].html;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, k] = pair.split(':').map(s => s.trim());
        if (attr && k) el.setAttribute(attr, t(k));
      });
    });
    document.title = t('meta.title');
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.content = t('meta.desc');
    document.querySelectorAll('.lang-switch button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });
    loadFont(lang);
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  function set(lang) {
    if (!LANGS[lang] || lang === api.lang) return;
    api.lang = lang;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}
    const u = new URL(location.href);
    if (lang === DEFAULT) u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
    history.replaceState(null, '', u);
    apply();
  }

  function buildSwitch() {
    document.querySelectorAll('.lang-switch').forEach(box => {
      box.innerHTML = Object.entries(LANGS).map(([k, v]) =>
        `<button type="button" data-lang="${k}" lang="${v.html}" aria-pressed="false">${v.label}</button>`).join('');
      box.addEventListener('click', e => {
        const b = e.target.closest('button[data-lang]');
        if (b) set(b.dataset.lang);
      });
    });
  }

  const api = window.i18n = { lang: DEFAULT, langs: LANGS, t, set, apply };

  captureZh();
  buildSwitch();
  api.lang = detect();
  apply();
})();
