// ===== 修正49：縦画面専用のゲームにする（プロ野球・タイトル・サッカー・AI戦略のすべて） =====
// ご指示：「これからは横画面にはできない仕様にして縦画面専用ゲームとする」「サッカーもふくめて全部」
// ・プロ野球：端末の向き・前の設定（自動／横画面）に関係なく、いつも縦画面（縦長のキャンバス）で表示する。
//   設定「画面の向き」は残すが、選ぶと「縦画面専用です」と出すだけ（横画面には切りかえられない）。
//   セーブの中の設定（cfg.ori）は消さない。読みこんだとき、ブラウザでは '縦画面'（tate）にそろえる（前の版で読んでも縦画面になるだけ）。
// ・横長の窓（パソコン・タブレットを横にしたとき）：プロ野球はもとから中央に縦長の列を置く作り（ptEnsure）。
//   タイトル・はじめからの画面・AI戦略・横長のまま残っている一部の場面（バッティングセンターなど）も、同じ幅の縦長の列に収める。
//   タイトルの文字の大きさは、もとは窓の幅（vw）で決めていたので、列のときは列の幅で決めなおす（スマホの縦画面と同じ大きさになる）。
//   サッカーは、もとから縦長の列（幅430まで）で表示しているので、横長の窓でも変えない（サッカーの中身・見た目・機能は変えない）。
// ・スマホを横に持ったとき（横長で高さが低いとき）：「縦にしてください」の案内を全面に出す（ゲームは止めない。縦にもどすと消える）。
//   全画面のときは、できる端末では画面の向きを縦に固定する（screen.orientation.lock。できない端末では何もしない）。
// ・試合の計算・乱数・セーブ・ヘッドレス（何もしない）・1035 FINAL・サッカーの処理は変えない。
// ・window.__PT_OFF（前からある試験用の隠しスイッチ：横のキャンバスで描く）は試験のためにそのまま残す。ゲームの中から切りかえる方法はない。
const P49 = { on: typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__HEADLESS, colW: 0, mode: '', last: '' }; // ヘッドレス（__HEADLESS）では何もしない（タイマーも作らない）
// プロ野球：いつも縦画面
{ const _pm = ptMode; ptMode = function (N) { if (!P49.on) return _pm.apply(this, arguments); if (N && N.cfg && typeof N.cfg === 'object' && N.cfg.ori !== 'tate') N.cfg.ori = 'tate'; return 'tate'; }; } // ヘッドレスでは前のまま（縦画面の道に入らない）。ブラウザでは前の設定（自動・横画面）を縦画面にそろえる
{ const _nc = npbCfg; npbCfg = function (N) { const C = _nc.apply(this, arguments); if (P49.on && C && C.ori !== 'tate') C.ori = 'tate'; return C; }; }
const P49_MSG = ['このゲームは縦画面専用です。', '横画面には切りかえられません。', '', 'スマホは縦に持って遊んでください。パソコンでは、画面の中央に縦長の画面を出します。'];
{ const _pk = NpbScene.prototype.pick; NpbScene.prototype.pick = function (title, items, o) { if (P49.on && title === '画面の向き（プロ野球）') return this.info('画面の向き', P49_MSG).then(() => -1); return _pk.apply(this, arguments); }; }
{ const _sy = NpbScene.prototype.say; NpbScene.prototype.say = function (t, col) { if (P49.on && typeof t === 'string' && t.startsWith('画面の向き：')) t = '画面の向き：縦画面だけです（このゲームは縦画面専用）'; return _sy.call(this, t, col); }; }
// 縦長の列の幅：プロ野球の縦画面（ptEnsure）と同じ決め方（横長なら 高さ×0.56、縦長なら画面の幅いっぱい）
function p49ColW() { const vw = window.innerWidth, vh = window.innerHeight; return vw > vh * 0.8 ? Math.round(Math.min(vw, vh * 0.56)) : vw; }
function p49Mode() { const vw = window.innerWidth, vh = window.innerHeight; if (vw > vh && vh < 500) return 'rot'; if (vw > vh * 0.8) return 'col'; return 'tate'; }
const P49_CSS = `
html.p49col #title .col,html.p49col #newgame .col{max-width:var(--p49w)}
html.p49col .screen .emblem{width:min(calc(var(--p49u) * 118),600px);height:min(calc(var(--p49u) * 118),600px)}
html.p49col .screen .kicker{font-size:clamp(14px,calc(var(--p49u) * 4.2),20px)}
html.p49col .screen .w-dot{font-size:clamp(42px,calc(var(--p49u) * 13),76px)}
html.p49col .screen .w-main{font-size:clamp(66px,calc(var(--p49u) * 22),132px)}
html.p49col .screen .w-main.w-two{font-size:clamp(40px,calc(var(--p49u) * 13.6),66px)}
html.p49col .screen .ribbon{font-size:clamp(13px,calc(var(--p49u) * 3.8),17px)}
html.p49col #npb-ai-strategy{left:calc(50% - var(--p49w) / 2)!important;right:auto!important;width:var(--p49w)!important;max-width:var(--p49w)!important}
#p49rot{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;background:#02040a;color:#f1f4fa;font:700 16px/1.6 "NPBSans",system-ui,sans-serif;text-align:center;padding:16px;touch-action:none}
#p49rot small{display:block;font-weight:500;font-size:13px;color:#b8c3d9}
#p49rot .ph{width:44px;height:76px;border:3px solid #f5c542;border-radius:9px;position:relative;animation:p49turn 1.8s ease-in-out infinite}
#p49rot .ph:after{content:"";position:absolute;left:50%;bottom:6px;width:10px;height:3px;margin-left:-5px;border-radius:2px;background:#f5c542}
@keyframes p49turn{0%,25%{transform:rotate(-90deg)}60%,100%{transform:rotate(0)}}
@media (prefers-reduced-motion:reduce){#p49rot .ph{animation:none}}
html.p49rot #p49rot{display:flex}
html.p49rot #npb-ai-strategy{visibility:hidden}
`;
function p49Ensure() {
  if (!document.getElementById('p49css')) { const s = document.createElement('style'); s.id = 'p49css'; s.textContent = P49_CSS; (document.head || document.documentElement).appendChild(s); }
  if (!document.getElementById('p49rot') && document.body) { const d = document.createElement('div'); d.id = 'p49rot'; d.setAttribute('role', 'alert'); d.innerHTML = '<div class="ph" aria-hidden="true"></div><div>このゲームは縦画面専用です<small>スマホを縦にしてください</small></div>'; document.body.appendChild(d); }
}
// 横のキャンバス（#game）：横長の窓では、列の幅に収まる大きさにする（ホストの fit() のあとで直す）
function p49FitGame() { const g = document.getElementById('game'); if (!g) return; const vh = window.innerHeight, s = Math.min(P49.colW / 640, vh / 360); g.style.width = Math.floor(640 * s) + 'px'; g.style.height = Math.floor(360 * s) + 'px'; }
function p49Apply() {
  if (!P49.on || !document.documentElement) return;
  try {
    p49Ensure();
    const m = p49Mode(), w = p49ColW(), key = m + '|' + w + '|' + window.innerWidth + 'x' + window.innerHeight; P49.mode = m; P49.colW = w;
    const R = document.documentElement; R.style.setProperty('--p49w', w + 'px'); R.style.setProperty('--p49u', (w / 100) + 'px'); // --p49u：列の幅の1%（タイトルの文字の大きさは、もとは窓の幅の %＝vw で決めていた）
    R.classList.toggle('p49col', m === 'col'); R.classList.toggle('p49rot', m === 'rot');
    if (m === 'col') p49FitGame();
    P49.last = key;
  } catch (e) { }
}
function p49Lock() { try { if (screen.orientation && typeof screen.orientation.lock === 'function' && (document.fullscreenElement || document.webkitFullscreenElement)) screen.orientation.lock('portrait').catch(() => { }); } catch (e) { } }
if (P49.on) {
  try {
    window.addEventListener('resize', () => { p49Apply(); setTimeout(p49Apply, 0); });
    window.addEventListener('orientationchange', () => setTimeout(p49Apply, 60));
    document.addEventListener('fullscreenchange', () => { p49Lock(); setTimeout(p49Apply, 60); });
    document.addEventListener('webkitfullscreenchange', () => { p49Lock(); setTimeout(p49Apply, 60); });
    // ホストの fit() が #game の大きさを書きもどすことがあるので、ときどき確かめる（変わっていなければ何もしない）
    setInterval(() => { try { const k = p49Mode() + '|' + p49ColW() + '|' + window.innerWidth + 'x' + window.innerHeight; if (k !== P49.last) p49Apply(); else if (P49.mode === 'col') { const g = document.getElementById('game'); if (g && parseFloat(g.style.width) > P49.colW + 1) p49FitGame(); } } catch (e) { } }, 400);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', p49Apply); else p49Apply();
    window.__p49 = { mode: () => P49.mode, colW: () => P49.colW, apply: p49Apply, msg: P49_MSG };
  } catch (e) { }
}
