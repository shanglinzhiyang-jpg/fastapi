'use strict';
// DOT-NPB ヘッドレス：ブラウザの代わりの最小の環境（画面・音・入力は何もしない）。試合の計算に必要なものだけ本物を使う
// ・Math.random は種つきの乱数（xorshift）に置きかえる（ブラウザの試験と同じ式。状態をセーブに残して、続きから同じ乱数で進められる）
// ・det: true のときは時刻も固定する（ブラウザの試験の「決まった結果」モードと同じ）
function makeRng(seed) {
  let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  let x = h || 1; const f = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; if (f.tr) f.tr(); return x / 4294967296; }; f.tr = null; /* tr：試験で乱数を引いた場所を調べるとき */
  f.getState = () => x; f.setState = v => { x = (v >>> 0) || 1; }; f.seed = seed; f.initial = h || 1; return f;
}
function noop() { }
function ctx2d() {
  const store = { canvas: null };
  return new Proxy(store, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return s => ({ width: String(s || '').length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) => ({ width: w || 1, height: h || 1, data: new Uint8ClampedArray(Math.max(4, Math.min(4 * 64 * 64, 4 * (w || 1) * (h || 1)))) });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => ({ addColorStop: noop });
      if (k === 'createPattern') return () => null;
      if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (k === 'isPointInPath') return () => false;
      return noop;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
function el(tag) {
  const e = {
    tagName: String(tag || 'div').toUpperCase(), nodeType: 1, style: {}, dataset: {}, children: [], childNodes: [], attributes: {}, width: 300, height: 150, textContent: '', innerHTML: '', value: '', hidden: false, scrollTop: 0, scrollHeight: 0, offsetParent: null, parentNode: null,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    appendChild(c) { this.children.push(c); return c; }, append: noop, prepend: noop, before: noop, after: noop, remove: noop, replaceChildren: noop, insertAdjacentHTML: noop, insertBefore(c) { return c; }, removeChild(c) { return c; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] == null ? null : this.attributes[k]; }, removeAttribute(k) { delete this.attributes[k]; },
    addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true, querySelector: () => null, querySelectorAll: () => [], getElementsByTagName: () => [], getElementsByClassName: () => [],
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }), focus: noop, blur: noop, click: noop, closest: () => null, contains: () => false, matches: () => false,
    getContext() { const c = ctx2d(); c.canvas = this; return c; }, toDataURL: () => 'data:,', toBlob: f => f && f(null), cloneNode() { return el(tag); }, showModal: noop, close: noop, scrollIntoView: noop, animate: () => ({ finished: Promise.resolve(), cancel: noop }),
  };
  return e;
}
function makeWindow(opt) {
  opt = opt || {};
  const rng = makeRng(opt.seed == null ? Date.now() : opt.seed);
  const mem = new Map(), byId = new Map();
  const doc = {
    createElement: el, createElementNS: (ns, t) => el(t), createTextNode: t => ({ nodeType: 3, textContent: String(t) }), createDocumentFragment: () => el('frag'),
    getElementById: id => { if (!byId.has(id)) byId.set(id, el('div')); return byId.get(id); }, querySelector: () => null, querySelectorAll: () => [], getElementsByTagName: () => [],
    body: el('body'), head: el('head'), documentElement: el('html'), addEventListener: noop, removeEventListener: noop, activeElement: null, hidden: true, visibilityState: 'hidden',
    fonts: { load: () => Promise.resolve([]), ready: Promise.resolve(), check: () => true, add: noop }, fullscreenElement: null, cookie: '',
  };
  const w = {
    document: doc, navigator: { userAgent: 'DOT-NPB headless', language: 'ja-JP', languages: ['ja-JP'], maxTouchPoints: 0, onLine: false, vibrate: noop },
    location: { href: 'headless://dot-npb/', protocol: 'headless:', hash: '', search: '', reload: noop },
    localStorage: { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); }, clear: () => mem.clear(), key: i => [...mem.keys()][i] || null, get length() { return mem.size; } },
    sessionStorage: null, indexedDB: undefined,
    Image: class { constructor() { this.width = 0; this.height = 0; this.complete = false; this.onload = null; this.onerror = null; } set src(v) { this._src = v; } get src() { return this._src; } },
    requestAnimationFrame: () => 0, cancelAnimationFrame: noop, getComputedStyle: () => ({ getPropertyValue: () => '' }), matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }),
    MutationObserver: class { observe() { } disconnect() { } takeRecords() { return []; } }, ResizeObserver: class { observe() { } disconnect() { } }, IntersectionObserver: class { observe() { } disconnect() { } },
    HTMLElement: class { }, HTMLAnchorElement: class { click() { } }, Blob: globalThis.Blob, URL: globalThis.URL,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true, alert: noop, confirm: () => true, prompt: () => null, open: () => null, scrollTo: noop, setTimeout, clearTimeout, setInterval, clearInterval,
    innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, screen: { width: 960, height: 540 }, history: { pushState: noop, replaceState: noop, back: noop, state: null },
    __HEADLESS: 1, __TM_TEST: 1, __rng: rng,
  };
  w.window = w; w.self = w; w.globalThis = w;
  doc.defaultView = w;
  return w;
}
/* Math.random・時刻をエンジンの読み込みの前に置きかえる（エンジンは読み込むときに Math.random を覚える） */
function installGlobals(w, opt) {
  const saved = { random: Math.random, Date: globalThis.Date, perfNow: performance.now.bind(performance) };
  w.__glob = { random: w.__rng, Date: saved.Date, perfNow: saved.perfNow }; w.__rawNow = () => Number(process.hrtime.bigint()) / 1e6; /* O57e〜：物理の記録の時間を計る生の時計（どのヘッドレスの時計も進めない。saved.perfNow は2つめ以降のヘッドレスでは1つめの時計になるので使わない） */
  if (opt && opt.det) { let t = 0; const t0 = 1795000000000; w.__detReset = () => { t = 0; }; w.__detGet = () => t; w.__detSet = v => { t = Number(v) || 0; }; const RD = saved.Date; class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(t0 + Math.floor(t)); } static now() { return t0 + Math.floor(t); } } w.Date = FD; w.__glob.Date = FD; w.__glob.perfNow = () => (t += 0.01); }
  activate(w);
  for (const k of ['window', 'document', 'localStorage', 'navigator', 'location', 'requestAnimationFrame', 'Image', 'getComputedStyle', 'matchMedia', 'MutationObserver', 'HTMLElement', 'alert', 'confirm']) if (!(k in globalThis)) globalThis[k] = w[k];
  return saved;
}
/* 1つのプロセスで複数のゲームを動かすとき：命令を実行する前に、そのゲームの乱数・時計を有効にする */
function activate(w) { const g = w.__glob; if (!g) return; Math.random = g.random; globalThis.Date = g.Date; performance.now = g.perfNow; }
module.exports = { makeWindow, installGlobals, makeRng, activate };
