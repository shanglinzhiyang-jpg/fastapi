kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat >> $O/notes.txt <<'EOF'
- 16:33 s3_g9（古い版 v1、O57z→O57z2）：直した版 3モードとも PASS（取り消しのあと一覧の st がすべて ok・対照と同じ・relinked 2・left 0）。
  __ARCREL_OFF と直す前の版は 3モードとも 'saving' が残る（firstDiff 2）＝不具合が再現し、直しで消えることを確認。最終の版で版2を回す。
EOF
cat > $S/harness/ci4_prof.js <<'EOF'
// CI4 P-1 の原因を調べる（診断だけ）：配球の監査の集計の関数を、本物のセーブで1回ずつ・3回ずつ呼び、かかった時間（外の時計 process.hrtime）を測る
// node ci4_prof.js <headlessDir> <save.json> <out.json>
const fs = require('fs'), path = require('path');
const [hd, save, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const t = f => { const a = process.hrtime.bigint(); const r = f(); return [Number(process.hrtime.bigint() - a) / 1e6, r]; };
(async () => {
  const H = new DotHeadless({ seed: 41, quiet: true }); const r0 = await H.run({ command: 'loadSave', args: { path: path.resolve(save) } });
  const ev = s => H.ev(s), N = H._need(), out = { load: r0.ok !== false };
  const ys = ev('plogYears')(N), y = ys[0]; const [msCols, C] = t(() => ev('plogCols')(N, y)); const [msCols2] = t(() => ev('plogCols')(N, y));
  out.plog = { years: ys, y, np: C && C.np, msCols, msColsCached: msCols2 };
  const book = N.S.ai1035; out.book = { recentGames: (book.recent || []).length, rows: (book.recent || []).reduce((s, g) => s + ((g.rows || []).length), 0), statKeys: Object.keys(book.stat || {}).length, json: JSON.stringify(book.recent || []).length };
  const F = {
    center_team: () => ev('ci4Center')(C, {}, 'team'), center_count: () => ev('ci4Center')(C, {}, 'count'), center_c: () => ev('ci4Center')(C, {}, 'c'),
    count12: () => ev('ci4Count12')(C, {}), battery_C: () => ev('ci4Battery')(N, 'C'), battery_X: () => ev('ci4Battery')(N, 'X'),
    audit: () => ev('ci4Audit')(N, {}), dictStats: () => ev('ci4DictStats')(ev('FINAL_RULES')), dictFire: () => ev('ci4DictFire')(ev('FINAL_RULES'), book), repeat: () => ev('ci4Repeat')(book.recent, {}),
    recentJson: () => JSON.stringify(book.recent || []).length, statJson: () => JSON.stringify(book.stat || {}).length,
  };
  out.ms = {};
  for (const [k, f] of Object.entries(F)) { const xs = []; for (let i = 0; i < 3; i++) xs.push(+t(f)[0].toFixed(1)); out.ms[k] = xs; console.log(k, xs.join(' ')); }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.plog), JSON.stringify(out.book));
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
EOF
cd $S/harness && node --check ci4_prof.js && echo OK; grep -n "^  ev(\| ev(s" $S/headless151c/headless-api.js | head -3