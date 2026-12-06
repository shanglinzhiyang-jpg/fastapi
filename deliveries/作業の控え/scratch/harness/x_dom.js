const { boot } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 7, det: true }); const st = JSON.stringify((j => j.state || j)(JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))));
 await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, st); await B.p.waitForTimeout(800);
 console.log(await B.p.evaluate(() => [...document.body.children].map(e => `${e.tagName}#${e.id}.${String(e.className).slice(0,30)} ${getComputedStyle(e).display} z${getComputedStyle(e).zIndex}`).join('\n')));
 await B.b.close(); process.exit(0); })();
