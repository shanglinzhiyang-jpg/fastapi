// 納品130b 最終の版（headless176f＝176b ＋ 説明だけ）：ファイルの頭に版 2 の説明、schema に searchVersion
const fs = require('fs'); const [f, sch] = process.argv.slice(2); let s = fs.readFileSync(f, 'utf8');
const a = ` * 試合の記録の読み方：自分の試合のログ（S.log）`;
if (s.split(a).length !== 2) { process.stdout.write('NOMATCH head\n'); process.exit(1); }
s = s.replace(a, () => ` * 納品130b：探索の版（spec.searchVersion）。2（新しいキャンペーンの既定）＝出場の見こみ・段ごとの許し幅・この試合でもう1回試す値打ち（EI）で止める。
 *   1＝納品130a と同じ探索（searchVersion の無い古い campaign.json は 1 として再開する）。単純探索（naive）はどちらでも同じ。
` + a);
fs.writeFileSync(f, s);
const J = JSON.parse(fs.readFileSync(sch, 'utf8')); const pr = J.properties || (J.$defs && J.$defs.spec && J.$defs.spec.properties);
if (!pr || !pr.strategy) { process.stdout.write('NO strategy in schema\n'); process.exit(1); }
const o = {}; for (const k of Object.keys(pr)) { o[k] = pr[k]; if (k === 'strategy') o.searchVersion = { enum: [1, 2], default: 2, description: '探索の版（納品130b）。2＝出場の見こみ（出るかどうかは種では選べない）・上の段から順に、決めた許し幅の中で比べる・この試合でもう1回試す値打ち（EI）が段ごとの線より小さければ止める（新しいキャンペーンの既定）。1＝納品130a と同じ探索。searchVersion の無い古い campaign.json は 1 として再開する。strategy が naive のときはどちらでも同じ' }; }
for (const k of Object.keys(pr)) delete pr[k]; Object.assign(pr, o);
fs.writeFileSync(sch, JSON.stringify(J, null, 2) + '\n'); process.stdout.write('OK\n'); process.exit(0);
