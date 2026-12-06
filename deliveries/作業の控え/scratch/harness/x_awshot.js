const fs = require('fs'); const { boot } = require('./lib');
const [html, save, png] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 412, height: 900 }); const j = JSON.stringify((r => r.state || r)(JSON.parse(fs.readFileSync(save, 'utf8'))));
  const H = await B.p.evaluate(async j => { const ev = window.__tmEval, G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; ev('openNPB')(G); const N = G.state.npb;
    const cv = document.createElement('canvas'); cv.width = 412 * 2; cv.height = 2600 * 2; cv.style.cssText = 'position:fixed;left:0;top:0;width:412px;height:2600px;z-index:99999;background:#101626'; document.body.append(cv); const c = cv.getContext('2d'); c.scale(2, 2);
    c.fillStyle = '#101626'; c.fillRect(0, 0, 412, 2600); const sc = { sub: { lead: 2 }, page: {}, act(f) { f(); }, card() { }, say() { }, queue: [] }; const hh = ev('ptLeadV2')(c, sc, N, 12, 0, 388); return { hh, url: cv.toDataURL('image/png') }; }, j);
  fs.writeFileSync(png, Buffer.from(H.url.split(',')[1], 'base64')); console.log('h', H.hh); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
