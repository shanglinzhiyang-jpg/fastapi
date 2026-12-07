'use strict';
// ゲームのHTML（単一ファイル）から、ヘッドレス用のエンジン engine.js を作る（tools/headless_build.py と同じ処理を Node.js で）
// ・野球の本体（NPB_factory）と球団ロゴの表だけを取り出す。画像・フォントのデータ（base64）は空にする。サッカー・画面の土台は入れない
const fs = require('fs'), path = require('path'), crypto = require('crypto');
function buildEngine(src, dst) {
  const h = fs.readFileSync(src, 'utf8'), bodies = []; const re = /<script([^>]*)>/g; let m;
  while ((m = re.exec(h))) { const s = h.indexOf('>', m.index) + 1, e = h.indexOf('</script>', m.index); bodies.push(h.slice(s, e)); }
  const logos = bodies.find(b => b.trimStart().startsWith('window.__DOT_ASSETS')), eng = bodies.find(b => b.slice(0, 400).includes('function NPB_factory(E)'));
  if (!logos || !eng) return { ok: false, error: { code: 'NOT_GAME', message: 'DOT-NPB のゲームのHTMLではないようです' } };
  const strip = s => s.replace(/(data:[a-z/+.-]+;base64,)[A-Za-z0-9+/=]{64,}/g, '$1');
  const meta = { source: path.basename(src), sha256: crypto.createHash('sha256').update(h, 'utf8').digest('hex'), engineBytes: 0 };
  const B = strip(eng); meta.engineBytes = B.length;
  const head = 'module.exports = function (window) {\nconst document = window.document, localStorage = window.localStorage, navigator = window.navigator, location = window.location, Image = window.Image, requestAnimationFrame = window.requestAnimationFrame, getComputedStyle = window.getComputedStyle, matchMedia = window.matchMedia, indexedDB = window.indexedDB, Blob = window.Blob, URL = window.URL, HTMLElement = window.HTMLElement, HTMLAnchorElement = window.HTMLAnchorElement, MutationObserver = window.MutationObserver, devicePixelRatio = 1, innerWidth = 960, innerHeight = 540;\n';
  const out = `/* DOT-NPB エンジン（ヘッドレス用・自動生成）。もとのゲーム: ${meta.source} sha256 ${meta.sha256} */\n` + head + strip(logos) + '\n;\n' + B + '\n;\nreturn { NPB_factory, meta: ' + JSON.stringify(meta) + ' };\n};\n';
  const tmp = dst + '.tmp'; fs.writeFileSync(tmp, out); fs.renameSync(tmp, dst);
  return { ok: true, engine: dst, bytes: out.length, source: meta.source, sha256: meta.sha256 };
}
module.exports = { buildEngine };
