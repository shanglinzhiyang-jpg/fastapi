// 使い方: node plan_only.js <HD> <save> <spec.json> [上書きJSON]
const path = require('path'), fs = require('fs'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]);
  const spec = Object.assign(JSON.parse(fs.readFileSync(process.argv[4], 'utf8')), process.argv[5] ? JSON.parse(process.argv[5]) : {});
  const p = await h.run({ command: 'campaignPlan', args: spec }); process.stdout.write(JSON.stringify(p).slice(0, 1500) + '\n'); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
