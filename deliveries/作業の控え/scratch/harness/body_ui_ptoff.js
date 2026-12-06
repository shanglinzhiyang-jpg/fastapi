// body_ui.js を、試験用の隠しスイッチ window.__PT_OFF（横のキャンバスで描く）をつけて動かす。
// 修正49（縦画面専用）のあとも、横長の画面の描画のコードがこわれていないかだけを見るためのもの（ゲームの中からは横にできない）。
const lib = require('./lib'); const b0 = lib.boot;
lib.boot = async (file, opt) => { const r = await b0(file, opt); await r.p.addInitScript(() => { window.__PT_OFF = true; }); await r.p.evaluate(() => { window.__PT_OFF = true; }); return r; };
require('./body_ui.js');
