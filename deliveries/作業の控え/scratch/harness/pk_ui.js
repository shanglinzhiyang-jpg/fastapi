// 修正32（ブラウザ）：球場のくわしい設定の画面（390px・360px）を開き、写真を撮る。設定した球場で日を進めても止まらない
// node pk_ui.js <html> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
const [file, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
async function newCustom(p, slot) {
  return p.evaluate((slot) => {
    const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 },
      profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: slot,
      custom: { slot, name: 'ドット・ドリームス', short: 'ドット', color: '#c8102e', budget: 'free' } };
    const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return true;
  }, slot);
}
// 画面のモーダルを開いて写真を撮る（台本の sc ではなく、ゲームの画面そのもの）
async function shot(p, name, js) {
  await p.evaluate((js) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); (new Function('sc', 'ev', 'N', js))(sc, ev, N); }, js);
  await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${name}.png` });
  const m = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], M = sc.modal; const LL = M ? (M.items || M.lines || M.L || []) : []; return M ? { kind: M.kind, title: M.title, n: LL.length, l0: String(LL[0] && typeof LL[0] === 'object' ? LL[0].label : LL[0] || ''), ll: String(LL.length ? (typeof LL[LL.length - 1] === 'object' ? LL[LL.length - 1].label : LL[LL.length - 1]) : '') } : null; });
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); await p.waitForTimeout(200);
  return m;
}
(async () => {
  const errs = [], shots = {};
  for (const w of [390, 360]) {
    const A = await boot(file, { seed: 191 }); await A.p.setViewportSize({ width: w, height: 844 }); await newCustom(A.p, 'C'); await A.p.waitForTimeout(500);
    // 東京ドームと同じにしてから、左翼を短く（左右非対称）・天然芝に
    await A.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'); const P = ev('PK_REAL').find(x => x.k === 'tokyo'); ev('pkSet')(N, 'C', Object.assign(ev('pkFromReal')(P), { lf: 94, turf: 'nat' })); });
    shots[w] = {
      edit: await shot(A.p, `pk_${w}_1_edit`, `ev('tedMenu')(sc, N)`),
      size: await shot(A.p, `pk_${w}_2_size`, `sc.pick('球場の広さ', ev('TED_SIZE').map(([v, l, f]) => ({ label: l, right: '本塁打×' + f.toFixed(2) })).concat([{ label: 'くわしく決める（距離・屋根・芝など）', right: '設定中' }]), { note: '本拠地の試合の本塁打の出やすさ（両チームとも）。開幕前なら今季から、シーズン中は翌年から。\\n「くわしく決める」：左翼・左中間・中堅・右中間・右翼の距離、フェンスの高さ、屋根、芝、ファウルゾーン。実在の球場の寸法からも選べる。' })`),
      menu: await shot(A.p, `pk_${w}_3_detail`, `ev('pkMenu')(sc, N, 'C')`),
      real: await shot(A.p, `pk_${w}_4_real`, `ev('pkPickReal')(sc, N, 'C')`),
      fx: await shot(A.p, `pk_${w}_5_effect`, `sc.info('この球場の効き目', [ev('pkShort')(ev('pkLatest')(N, 'C')), ''].concat(ev('pkFxLines')(ev('pkLatest')(N, 'C'))))`),
      dist: await shot(A.p, `pk_${w}_6_left`, `ev('pkPickNum')(sc, '左翼までの距離', 94, [88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110], 'm', '両翼（ポール際）までの距離。短いと、そちらへ引っぱる打者の本塁打が増える。')`),
    };
    if (w === 390) { // 日を進める（設定した球場で試合）
      await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 6);
      shots.play = await A.ev(`(() => { const N = CUR_N, S = N.S; return { done: S.done, dome: DOME.slice(), hr: +parkHR(N, S, 'C').h.toFixed(3), pk: !!pkEffOf(N, 'C', S), list: parkName(N, S, 'C') }; })()`);
    }
    errs.push(...A.errs); await A.b.close().catch(() => { });
  }
  const s = shots[390], t = shots[360];
  T('PK-UI-01', 'ブラウザ：球団のエディット・球場の広さ（「くわしく決める」）・くわしい設定（13項目）・実在の球場（18）・効き目（1行目は「左翼94・右翼100・中堅122・ドーム」、最後に倍率とシーズンの増え方のちがいの注意）・距離の選択の画面が開く（390px・360px）', ['edit', 'size', 'menu', 'real', 'fx', 'dist'].every(k => s[k] && t[k]) && s.menu.n === 13 && s.real.n === 18 && s.size.n === 4 && /左翼94・右翼100・中堅122・ドーム/.test(s.fx.l0) && /左翼94・右翼100/.test(t.fx.l0) && /頭打ち/.test(s.fx.ll), { w390: s, w360: t });
  T('PK-UI-02', 'ブラウザ：くわしい設定の球場で日を進めても止まらず、試合に効いている（本塁打の出やすさ・天然芝の東京ドームの寸法）', shots.play && shots.play.done > 0 && shots.play.pk && shots.play.hr > 1.1, shots.play);
  T('PK-UI-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 10));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('PK-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
