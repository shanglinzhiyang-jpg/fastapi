// D46（PRG-2.5・O57zh4h の試験の前。計画 §10 D46。厳しくする向きだけ。道具/prg2f は prg2e の写し。prg2e は変えない）：道具の版 D46。書いた時刻は commit を見ること。
//   ・行の事実の別の実装 CX_SRC（cxRows。エンジンの prg2Cx・prg2Facts を使わない）：同じ守備の球団・同じ打席の 1 つ前・2 つ前の行（球の番号 n がちょうど 1・2 つ前の行だけ）の
//     実投球 [球種, コース, 指定の球, 打者の左右]、relFirst（いまの投手がこの試合でこの守備の球団の最初の投手でなく、いまの打席がその投手がこの試合で最初に出た打席）、
//     priorSame（同じ試合・同じ守備の球団・同じ投手・同じ打者のひとつ前の打席の、いまと同じカウント〔before が整数の時だけ〕の行の実投球の球種の集まり。無ければ null）、
//     first（n が 1 で同じ打席の前の行が無い）。この試合の前の行だけから作る（この行の実投球・あとの行は読まない）。例外の行・指定の球の行も次の行のための写しに入れる。
//   ・gz の行の 15 番目から（添え字 14〜23）に、記録の行の mask・outs・inn・diff・reject と、上の別の実装の prev1・prev2（[球種, コース, 指定の球 1/0]）・relFirst（1/0）・
//     priorSame（球種の並び か null）・first（1/0）を書く（前の 14 個は変えない）。試合の行に cols（列の名前の並び）を足した。
//   ・P5 に (p6)〜(p12) を足した（D46_SRC。語と表は道具の側の物。どれも [分母, 食いちがい] で、線は食いちがい 0。例外の行の記録の文もふくめ、例外の行の分は pExc と excBy に別に書く）：
//     p6＝「外角が続いている」など（SIDE-02 の語）で、同じ打席の前の 2 行の実投球が両方外角（打者の左右が同じ・lvCourse の名前に外角）でない、
//     p7＝「直前の緩い球」「緩い球に泳」「緩い球への対応が遅れ」（REACT-02・SPEED-02 の語）と「遅い球を意識させ」（SPEED-04。計画 D46 の追記 2）で、前の行が無い・指定の球・実投球が PT_M[t][0] > −8。「緩い球を継続／続け」は要求（合意の段は合意）の球種も PT_M[t][0] ≦ −8、
//     p8＝「交代直後」「代わった・上がった・交代したばかり」・救援の「今日・当日の状態・調子・出来」「状態は未知」で relFirst が立たない、
//     p9＝「…から入る」で first でない、p10＝「まだ観測できていない」「反応はまだつかめ…」で first でない、
//     p11＝TAN-14 の語（前打席の同じカウント…異なる）か TAN-14 で、priorSame が無い・空か、要求（合意）の球種が priorSame に入る、
//     p12＝「X を見せた後・見せたあと・見せておいた・見せてある・見せている・意識させた後…」「見せた X のあと」で X が球種の名・直球・速い球・横の変化・落ちる球・緩い球・高め・低め・内角・外角を言い、
//       前の行の実投球と合わない（前の行が無い時も食いちがい。指定の球の行も実投球で照らす。分類できない X は p12u に数えるだけ）。
//     参考（線なし）：p6f・p12f（合っているが前の行に指定の球がある）、p12u、i12s（SPEED-04「遅い球を意識させた後」の分母と食いちがい。D46 の追記 2 で p7 の線に入ったので、p7 の内訳として出すだけ）。
//     p5d＝表示した文の数と、そのうち上書きの表で外した文面（drop。新5・新6 の全部）が選ばれた数（線 0。D45 の p5 は変えない）。
//   ・lastDep を広げた (C) の照らし：lfReasons2・lfNew2・lfRec2・lfOld2（D43 の lf* と同じ数え方で、規則の要件が前の球を読む条件〔--lastconds の表。既定は同じ dir の 前の球を読む条件.tsv の
//     「1035が前の球を読む」が True の物〕のどれかを持つ物）。lfNew2p＝そのうち前の球を言う新しい文面（requires か意味の requires に prev の原子、または前の球の語）の数（参考）。
//   ・辞書：門に落ちた文面の表は <辞書の親>/結果/<--build の名前>（既定 prg2f_build）。dictChk に engExtraV・engExtraM（エンジンにあって TSV〔門と上書きの drop のあと〕に無い文面・意味の数）を足した。
//   ・require('./prg2_season.js') で CX_SRC・D46_SRC・cxRows・readLastConds を読める（単体試験・G3 が同じ定義を使う）。シーズンを回すのは node で直に呼んだ時だけ。
// D45（PRG-2.4・O57zh4f の試験の前。計画 §10 D45。厳しくする向きだけ）：道具の版 D45。
//   ・gz の行の最後（14 番目）に、記録の行の実投球の [球種, コース] を書く（近似をやめる。判定の台本・P15 の数えが使う）。
//   ・P5 に (p1)〜(p5) を足した。どれも [分母, 食いちがい] で、線は食いちがい 0：
//     p1＝表示した文に軌道が似る・重なる語がある数と、そのうち前の球の語（前の球・直前・1球前・ひとつ前の球・その球・前球）も同じ文にある数（文をまたいでも数える）、
//     p2＝「異なる変化方向」などの語がある数と、そのうち (B) の 3 つ（同じ打席の 1 球前の行の実投球がチェンジアップ・その行が指定の球でない・的の球種の変化の向きが PT_M でチェンジアップと 45 度以上ちがう）がそろわない数、
//     p3＝「ボール先行」の語がある数と、そのうち投げる前のカウントが b≦s（3-2 をふくむ。カウントが無い時も）の数、
//     p4＝「第二の決め球」の語がある数と、そのうち球種の名がすぐあとに入る（または TSU-13 が選ばれた）数、
//     p5＝表示した文の数と、そのうち外した文面（XSEQ-01-1〜3・TSU-13・辞書/新5 の drop の 15 本）が選ばれた、または記録の文にもどってその記録の文面が外した文面だった数。
//   ・道具の側の SKIP_TPL に XSEQ-01-1〜3・TSU-13 を足した（skipSel は 0 が決まり）。
// D42（2026-12-09。PRG-2.2 の正式の試験の前。計画 §10 D40・D42）：道具の版 D42。
// D44 の追記（PRG-2.3・O57zh4e の試験の前。厳しくする向きだけ）：P5 に hF を足した（表示した文が TAN-01・TAN-11・XSEQ-10-1〜3 で {finishPitch} が要求の球種と同じ、または照らせない＝食いちがい）。
// D44 の追記 2（同じく試験の前）：hF に TSU-13 を足し、hW を足した（表示した文が TSU-01・NIS-01・TAN-05 で {finishPitch} が要求の球種と違う、または照らせない＝食いちがい）。
// D44 の追記 3（同じく試験の前・厳しくする向き。道具の版 D44c）：シーズンの終わりに getCenterStats（読むだけ）を呼んで centerStats に残す。fpAfterCenter は呼んだあとのセーブ・乱数（fp と同じが決まり）。
//   ・辞書：門に落ちた文面の表は <辞書の親>/結果/prg2c_build（D44：prg2d_build、D45：prg2e_build）。上書きの表（<dir>/上書き_*.tsv の drop・forbids）をこの道具の中でも当て、文面の forbids を照らす（dictChk に forbids を足した）。
//   ・別の実装の原子 IA に要求のコースの区分 reqHigh・reqLow・reqInner・reqOuter（要求のコースの lvCourse の名前の「高め」「低め」「内角」「外角」）を足した。
//   ・選ばれた新しい文面：文面の forbids の原子が別の実装の原子にあれば数える（nw.vfbBad。0 が決まり）。
//   ・P5(e)(f)(g)（表示された文＝PRG2 の出力の文。記録の文にもどった物もふくむ）：p5.e 高さを変える語と、前の球と的（要求の段は要求、合意の段は合意のコース）の高さの帯（高め・低め・それ以外）が同じ、
//     p5.eSide 反対側の語と横の帯（内角・外角・それ以外）が同じ、p5.f 合意の段の語（選び直し・球種を変え・コースを変え・球種だけ・コースだけ）と要求・合意の食いちがい（D40 の原子の定義と、要求と合意を直に比べる定義の両方）、
//     p5.g2 2 ストライクの行の「早めに追い込む」「追い込みにいく」、p5.gFork「代わりにフォーク」、p5.skip 既存の文面の条件つきの除外で記録の文にもどった数（why 'skip'）。
//     D46 の追記 6：p5.hide 断りの文（候補が全部外れた行で、記録の文の代わりに出す決まった文）の数、p5.recShown 候補が全部外れた行で記録の文が出た数（線 0）。
//     D46 の追記 7（審査 3 回目の軽 5・軽 7）：p5.skip・p5.slots・lfRec・lfRec2 は記録の文にもどった数なので断りの文の行を除く。断りの文の行は lfHide・lfHide2 に数え、
//     p5.hideBy に「道（why：skip・slots）:原因の印（hc：skip・guard・flag・claim・last の + つなぎ）」ごとに数える。agg.rep に hideN・hideRep を足した（シーズンの合計で落ちていた）。
//   ・P5(h)（計画 §10 D43 の追記 2。道具の版 D43）：前の球と比べる主張を、表示の前の球（同じ打席の 1 球前の行の実投球。指定の球もふくむ）と照らす。p5.hZ「前の球…コースを変え・別のコース・コースを移」で
//     前の球と的のコースが同じ、p5.hT「前の球で〜た{球種}」で球種がちがう、p5.hS「前の球…速度帯が近い」で速度帯（PT_M の速さの差 ≦ 5。1035 の sameSpeed と同じ）が近くない、p5.hD「前の球…速度帯の異なる」で近い。
//     前の球が無い・球種が分からない時も食いちがいに数える（hNoPrev は前の球が無かった数）。
//     p5.lf*：表示の前の球が指定の球（forced）の行の、前の球を材料にする規則（FINAL_RULES の要件に last）の理由の数（lfReasons）、新しい文面が出た数（lfNew。0 が決まり）、
//     記録の文にもどった数（lfRec）、1035 の文面が出た数（lfOld）、そのうち記録の文面が XSEQ の数（lfXseq）。1035 は指定の球のあと h.last を書きかえないので、これらの 1035 の文は 2 球以上前の球と比べている。
//   ・fired.cond：新しい文面ごとに、別の実装の原子でその文面の条件（文面と意味の requires が全部あり forbids が無い・規則か anchor・段が同じ）が試合の行で成り立った回数（選ばれたかどうかによらない）。
//     判定の P7 は、場面だけの文面を、条件が試合で 1 回以上成り立った物だけ「場面だけ」に数える（D42。場面だけの文面にも IA の原子の照らしを当てる）。
// D30（2026-12-09）：legacy もはっきり setCi4Mode して getCi4Mode で確かめる（結果の ci4Mode）。center.manualSlot の名前を zone4Slot に（区画 4 の球。P15 の7）。
// CI4 PRG2 PRG-2：prg1_season.js の写し（prg1_season.js は変えない。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D22）。PRG-2 で足した所：
//   ・別の実装の原子 IA に捕手の主の型 cStyle=k（記録の行の style[0]）を足した（エンジンの prg2Atoms とは別に作る）。
//   ・型の家族 S. の文が選ばれた理由ごとに、記録の規則の型（FINAL_RULES の3つ目）が意味の cStyle と同じか（sRuleBad）、記録の行の主の型が同じか（sMainBad）を数える（0 が決まり）。
//   ・E1：判断のときの写しに主の型（style0＝st.prof.main）を足し、記録の行の style[0] と照らす。
//   ・games.jsonl.gz の行の最後に、記録の行の主の型（style[0]）を足した（判定の台本が S. の文と主の型を照らす）。
// --- 以下は prg1_season.js の説明 ---
// CI4 PRG2 PRG-1：1シーズンの記録を集めて、足した文面・意味を確かめる道具（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6・§10 D11・D13・D15）。
// PRG-0 の prg0_season.js を写して、PRG-1 の確かめを足した。ゲームのコードは変えない（読むだけ。E1 の包みは試験のプロセスの中だけ）。
// node prg1_season.js <headlessDir> <outPrefix> --mode strict|legacy --dict <辞書/新 の dir> [--year 2004] [--seed 601] [--team G] [--opts '{...}'] [--call 1|0] [--games 0] [--e1 1|0]
//   （D46 の prg2_season.js は加えて [--build prg2f_build] [--lastconds <前の球を読む条件.tsv>]）
//  PRG-0 と同じ所：新しいシーズン → モード → AI の設定 → 自分の球団の試合を1試合ずつ。--call 1 で試合ごとに getPitchReasons（audit つき・standard）を呼び、
//    行を <outPrefix>.games.jsonl.gz に書く。D8 の (a)〜(d)・中央・分類・A・Repeat-8・P9（20 試合ごと）。--call 0 は呼ばない（P2 の比べ）。
//  PRG-1 で足した所（__prg1chk。エンジンの中で読むだけ）：
//   ・事実の原子を、この道具の中で別に作る（PRG1_IA。記録の行の欄・lvCourse の表示の名前だけから。エンジンの prg2Atoms を使わない）。
//     ・エンジンの原子（prg2Atoms に同じ行を渡した物）と照らす。エンジンだけにある原子＝事実でないことを言う恐れ（不合格の数）、別の実装だけにある原子＝控えめ（参考）。
//     ・「前の球」は同じ守備の球団・同じ打席で、球の番号がちょうど1つ前の行だけ（抜けがあれば前の球の原子を作らない）。内角・外角は前の球と今の打者の左右が同じときだけ。
//   ・選ばれた新しい文面：文面の requires が全部、別の実装の原子にある。R. の文面は記録の規則と同じ規則。新しい意味は、記録の規則が anchor にあり、段が同じ、
//     意味の requires が全部あり、forbids がどれも無い。1つの行で同じ意味を2回使わない・mutex の意味を一緒に使わない。
//   ・差し込みの値：文面の差し込み（球種・コース・投手・前の球種・決め球）は記録の文から読みもどした値と同じ。行の欄の差し込み（カウント・アウト・走者・回・合意の球種とコース）は、
//     この道具で記録の行から作った値と同じ（読みもどしもこの道具の中の別の実装）。中央の語・中央のコースの値なし（区画 4 の球〔要求か合意が区画 4〕は center.zone4Slot に別に数える。D30 の前は manualSlot と呼んでいた）。
//   ・深い監査（ci4Audit）の写し：新しい文面の理由は記録の理由のまま渡す（ci4Audit は 1,035 の文面の決まりで確かめる道具なので。新しい文面の事実は上の別の実装で確かめる）。
//   ・発火の数：文面 ID ごと・意味 ID ごとに、試合で選ばれた回数（ok の物）。新しい文面ごとの確かめの不成立の数（nw.badV。1回でもあれば発火確認済みにしない）。選ばれずに記録の文に戻った物は理由ごとに数える。
//   ・辞書：--dict の TSV（意味_*.tsv・文面_*.tsv）を読み、エンジンに入った辞書（PRG2_NEW_MEANINGS・PRG2_NEW_VARIANTS）と ID・文・requires が同じかを数える。
//   ・例外の球（計画 §10 D15）：PRG2 の出力 0 が決まり（分類 exc＝出力のあった例外の行の数）。出力の無い例外の行は理由ごとの確かめ・A を飛ばし、数（excReasons・Aexc）を別に出す。
//     Repeat-8 の窓は、出力の無い行では画面に出る記録の文を入れる。
//   ・選ばない既存の文面（計画 §10 D16）が選ばれた数 skipSel（0 が決まり。道具の側の一覧で数える）。
//   ・E1（--e1 1）：シーズンの全部の行で、判断のときの写し（finalEvidence のときの st）と記録の行の欄が同じ（単体の E1 と同じ包み）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const a = process.argv.slice(2), hd = a[0], outP = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
// TSV（1行目は見出し）
const readTsv = p => { const L = fs.readFileSync(p, 'utf8').split('\n').filter(s => s.length); const h = L[0].split('\t'); return L.slice(1).map(s => { const c = s.split('\t'), o = {}; h.forEach((k, i) => { o[k] = c[i] == null ? '' : c[i]; }); return o; }); };
// D46 の (A) の別の実装（試験の道具の側。エンジンの prg2Cx・prg2Facts・prg2Game を使わない）。rows＝試合の記録の行の並び（両球団・記録の順。null をふくみうる）。
//   返す並びは rows と同じ添え字：{ p1, p2, relFirst, priorSame, first, nPrev }（null の行は null）。p1・p2＝同じ守備の球団・同じ打席で球の番号 n がちょうど 1・2 つ前の行の
//   [実投球の球種, 実投球のコース（整数でなければ null）, 指定の球 1/0, 打者の左右]。nPrev＝同じ打席の前の行の数（2 まで。n の抜けは見ない）。
//   文字に \ と ${ と ` を使わない（季節の道具の CHK・G3 の中にそのまま入れる）
const CX_SRC = `(rows) => {
  const out = [], pa = new Map(), p0 = new Map(), pfa = new Map(), bh = new Map(), isI = v => Number.isInteger(v);
  const snap = q => q ? [Array.isArray(q.actual) && q.actual[0] ? q.actual[0] : null, Array.isArray(q.actual) && isI(q.actual[1]) ? q.actual[1] : null, q.forced ? 1 : 0, q.side == null ? null : q.side] : null;
  for (const x of rows || []) {
    if (!x) { out.push(null); continue; }
    const P = pa.get(x.team), same = P && P.pa === x.pa ? P.a : [];
    const l1 = same.length ? same[same.length - 1] : null, l2 = same.length > 1 ? same[same.length - 2] : null;
    const q1 = l1 && l1.n === x.n - 1 ? l1 : null, q2 = q1 && l2 && l2.n === x.n - 2 ? l2 : null;
    const pk = x.team + '|' + x.p, fa = pfa.has(pk) ? pfa.get(pk) : x.pa;
    const relFirst = p0.has(x.team) && x.p != null && p0.get(x.team) !== x.p && fa === x.pa;
    const bf = Array.isArray(x.before) ? x.before : null, b = bf && isI(bf[0]) ? bf[0] : null, s = bf && isI(bf[1]) ? bf[1] : null;
    const hk = x.team + '|' + x.p + '|' + x.b, H = bh.get(hk) || []; let priorSame = null;
    if (b != null && s != null) { let e0 = null; for (let i = H.length - 1; i >= 0; i--) if (H[i].pa !== x.pa) { e0 = H[i]; break; } const a0 = e0 ? e0.c[b + '-' + s] : null; if (a0 && a0.length) priorSame = a0.slice(); }
    out.push({ p1: snap(q1), p2: snap(q2), relFirst, priorSame, first: x.n === 1 && !same.length, nPrev: Math.min(2, same.length) });
    if (P && P.pa === x.pa) { P.a.push(x); if (P.a.length > 2) P.a.shift(); } else pa.set(x.team, { pa: x.pa, a: [x] });
    if (!p0.has(x.team)) p0.set(x.team, x.p);
    if (!pfa.has(pk)) pfa.set(pk, x.pa);
    let e = H.length ? H[H.length - 1] : null; if (!e || e.pa !== x.pa) { e = { pa: x.pa, c: {} }; H.push(e); bh.set(hk, H); }
    const t = Array.isArray(x.actual) ? x.actual[0] : null; if (b != null && s != null && t) { const c = e.c[b + '-' + s] || (e.c[b + '-' + s] = []); if (!c.includes(t)) c.push(t); }
  }
  return out; }`;
const cxRows = new Function('return ' + CX_SRC)();
// D46：P5 (p6)〜(p12) の照らし（道具の側の語と表。エンジンの PRG2_TPL_FB・PRG2_PREV_WORDS・prg2Slow を使わない。読むのは 1035 の PT_N・PT_M と lvCourse の名前だけ）。
//   エンジンの中で評価する（季節の道具の CHK と G3 が同じ物を使う）。返す関数 (vt, c)：vt＝表示した文、c＝{ q1, q2（[球種, コース, 指定の球, 左右] か null）, side, tT（要求か合意の球種）,
//   relFirst, priorSame, first, tpl（表示した文の文面 ID）}。返り値 { n: 分母に入る照らし, bad: 食いちがい, info: 参考の数 }。文字に \ と ${ と ` を使わない
const D46_SRC = `(() => {
  const P6 = /外角(?:の球)?が続|外角を続け|外角続き/, P7 = /直前の緩い球|緩い球に泳|緩い球への対応が遅れ|遅い球を意識させ/, P7T = /緩い球を継続|緩い球を続け/;   // D46 の追記 2：SPEED-04「遅い球を意識させた後」も (p7)
  const P8 = /交代直後|(?:交代し|代わっ|上がっ)たばかり|(?:救援|リリーフ|継投|新しい投手|マウンドの投手)[^。]*?(?:今日|当日|この日)の(?:状態|調子|出来)|(?:救援|リリーフ)[^。]*?状態は(?:まだ)?未知/;
  const P9 = /から入(?:る|り|っ)/, P10 = /まだ観測でき(?:てい)?ない|反応(?:は|が)まだ(?:観測|つかめ|見られ|見え|分から)/, P11 = /前(?:の)?打席の同じカウント[^。]*?異な/;
  const P12A = /([^、。「」／：]*?)(?:を|は)(?:先に|すでに|まず|その前に|この打席で)?(?:見せ|意識させ)(?:た後|たあと|たその|たので|たから|た。|た」|た$|ておいた|てある|てあり|ている|ていま|ました|て意識させ)/g;
  const P12B = /見せた([^、。「」／：]{1,8}?)のあと/g, I12S = /遅い球を意識させ/;
  const PTN = Object.entries(PT_N), slow = t => !!(t && PT_M[t] && PT_M[t][0] <= -8);
  const deg = t => { const m = t && PT_M[t]; return m && (Math.abs(m[1]) + Math.abs(m[2]) > 0) ? Math.atan2(m[1], m[2]) * 180 / Math.PI : null; };
  const nm = (z, s) => { try { return String(lvCourse(z, s) || ''); } catch (e) { return ''; } };
  const cls = X => { const c = []; for (const [k, n] of PTN) if (n && X.includes(n)) c.push(['t', k]);
    if (/直球|速球|速い球/.test(X)) c.push(['t', 'st']);
    if (/横の変化|横に曲が|横の曲が|横変化/.test(X)) c.push(['lat']); if (/落ちる|縦の変化|縦に落ち|落差/.test(X)) c.push(['drop']); if (/緩い/.test(X)) c.push(['slow']);
    for (const w of ['高め', '低め', '内角', '外角']) if (X.includes(w)) c.push(['z', w]); return c; };
  const ok12 = (c, q, side) => { const t = q[0], z = q[1];
    if (c[0] === 't') return t === c[1];
    if (c[0] === 'lat') { const d = deg(t); return d != null && Math.abs(d) >= 45; }
    if (c[0] === 'drop') { const d = deg(t); return d != null && PT_M[t][2] > 0 && Math.abs(d) < 45; }
    if (c[0] === 'slow') return slow(t);
    if (!Number.isInteger(z)) return false; const w = nm(z, q[3]);
    if (c[1] === '高め' || c[1] === '低め') return w.includes(c[1]);
    return q[3] === side && w.includes(c[1]); };
  const C = new Map(), words = vt => { let w = C.get(vt); if (w) return w;
    w = { p6: P6.test(vt), p7: P7.test(vt), p7t: P7T.test(vt), p8: P8.test(vt), p9: P9.test(vt), p10: P10.test(vt), p11: P11.test(vt), i12s: I12S.test(vt), p12: [], p12u: 0 };
    for (const re of [P12A, P12B]) { re.lastIndex = 0; let m; while ((m = re.exec(vt))) { const cs = cls(m[1] || ''); if (cs.length) w.p12.push([m[1], cs]); else w.p12u++; } }
    w.any = w.p6 || w.p7 || w.p7t || w.p8 || w.p9 || w.p10 || w.p11 || w.i12s || w.p12.length > 0 || w.p12u > 0;
    if (C.size >= 8192) C.clear(); C.set(vt, w); return w; };
  return (vt, c) => { const r = { n: [], bad: [], info: [] }; vt = String(vt || ''); const w = words(vt); if (!w.any && c.tpl !== 'TAN-14') return r;
    const q1 = c.q1 || null, q2 = c.q2 || null, side = c.side, tT = c.tT || null;
    if (w.p6) { r.n.push('p6'); const ok = !!q1 && !!q2 && [q1, q2].every(q => q[3] === side && Number.isInteger(q[1]) && nm(q[1], q[3]).includes('外角')); if (!ok) r.bad.push('p6'); else if (q1[2] || q2[2]) r.info.push('p6f'); }
    if (w.p7 || w.p7t) { r.n.push('p7'); if (!q1 || q1[2] || !slow(q1[0]) || (w.p7t && !slow(tT))) r.bad.push('p7'); }
    if (w.p8) { r.n.push('p8'); if (!c.relFirst) r.bad.push('p8'); }
    if (w.p9) { r.n.push('p9'); if (!c.first) r.bad.push('p9'); }
    if (w.p10) { r.n.push('p10'); if (!c.first) r.bad.push('p10'); }
    if (w.p11 || c.tpl === 'TAN-14') { r.n.push('p11'); const ps = c.priorSame; if (!Array.isArray(ps) || !ps.length || !tT || ps.includes(tT)) r.bad.push('p11'); }
    if (w.p12.length) { r.n.push('p12'); if (!q1 || !w.p12.every(e => e[1].every(k => ok12(k, q1, side)))) r.bad.push('p12'); else if (q1[2]) r.info.push('p12f'); }
    if (w.p12u) r.info.push('p12u');
    if (w.i12s) { r.info.push('i12sN'); if (!q1 || q1[2] || !slow(q1[0])) r.info.push('i12sBad'); }
    return r; };
})()`;
// D46：P5 に足す数（CHK の o.p5 と集計の agg.p5 の初めの値。同じ物を使う）
const P5D46 = { p6: [0, 0], p7: [0, 0], p8: [0, 0], p9: [0, 0], p10: [0, 0], p11: [0, 0], p12: [0, 0], p5d: [0, 0], i12s: [0, 0], p6f: 0, p12f: 0, p12u: 0, lfReasons2: 0, lfNew2: 0, lfNew2p: 0, lfRec2: 0, lfOld2: 0, excBy: {}, lfHide: 0, lfHide2: 0, hideBy: {}, fin: [0, 0], finAll: 0, finNoPlan: 0 };   // 追記 7（審査 3 回目の軽 5・軽 7）：lfHide・lfHide2・hideBy。追記 8（審査 4 回目の中 1）：fin・finAll・finNoPlan
// D46：gz の行の列の名前（添え字 0〜13 は D45 までと同じ。14〜23 を足した）
const GZ_COLS = ['id', 'team', 'pa', 'n', 'side', 'forced', 'exception', 'req', 'ag', 'pitcher', 'reasons', 'before', 'style0', 'actual', 'mask', 'outs', 'inn', 'diff', 'reject', 'prev1[球種,コース,指定の球]', 'prev2[球種,コース,指定の球]', 'relFirst', 'priorSame', 'first'];
// D46 の (C)：前の球を読む条件の表（prg2_lastconds.py が engine.js から作った TSV。「1035が前の球を読む」が True の条件）
const readLastConds = p => { if (!p || !fs.existsSync(p)) throw new Error('STOP 前の球を読む条件の表が無い：' + p);
  const r = readTsv(p).filter(o => o['1035が前の球を読む'] === 'True').map(o => o['条件']).filter(Boolean).sort(); if (!r.length) throw new Error('STOP 前の球を読む条件の表が空：' + p); return r; };
// PRG-2：--dict はコンマで区切った dir の並び（辞書/新,辞書/新2）。dir ごとに名前の順で読む。D46：門に落ちた文面の表の dir の名前 bdir（既定 prg2f_build）
const loadDict = (dirs, bdir) => { const M = [], V = [], OV = []; for (const dir of String(dirs).split(',').filter(Boolean)) { const fsx = fs.readdirSync(dir).sort();
  for (const f of fsx) { if (/^意味_.*\.tsv$/.test(f)) M.push(...readTsv(path.join(dir, f))); if (/^文面_.*\.tsv$/.test(f)) V.push(...readTsv(path.join(dir, f))); if (/^上書き_.*\.tsv$/.test(f)) OV.push(...readTsv(path.join(dir, f))); } }
  // D42：上書きの表（drop は外す・forbids は原子を足す）をこの道具の中でも当てる（組み立ての prg2_build3.py と別の実装）
  const byV = new Map(V.map(v => [v.variantId, v])), drop = new Set();
  for (const o of OV) { const v = byV.get(o.variantId); if (!v) throw new Error('STOP 上書きの表の文面が辞書に無い：' + o.variantId);
    if (o.action === 'drop') drop.add(o.variantId); else if (o.action === 'forbids') v.forbids = [...String(v.forbids || '').split(',').filter(Boolean), ...String(o.value || '').split(',').filter(Boolean)].join(',');
    else if (o.action === 'requires') {   // D46 の追記 9（道具の読みの直し）：組み立て（prg2_build5.py の apply_overlay_rows）と同じく、文面の requires に原子を足す。新6 の上書き_D46.tsv に 4 行ある
      const at = String(o.value || '').split(',').filter(Boolean); if (!at.length) throw new Error('STOP 上書きの表の requires の値が空：' + o.variantId);
      const old = String(v.requires || '').split(',').filter(Boolean); v.requires = [...old, ...at.filter(a => !old.includes(a))].join(','); }
    else throw new Error('STOP 上書きの表の action が分からない：' + o.action); }
  // 計画 §10 D35（1 回目のシーズンのあと）：門に落ちた意味・文面（組み立てに入っていない。<辞書の親>/結果/prg2_build/門に落ちた文面.tsv）は照らさない。判定の reg_sets と同じ。
  //   前は落ちた物も TSV の行として照らし、エンジンに無いので「ちがう」に数えていた（1 回目：文面 882・意味 45＝門に落ちた数と同じ）
  const d0 = String(dirs).split(',').filter(Boolean)[0], rp = d0 ? path.join(path.dirname(path.resolve(d0)), '..', '結果', bdir || 'prg2f_build', '門に落ちた文面.tsv') : null;
  if (!rp || !fs.existsSync(rp)) throw new Error('STOP 門に落ちた文面.tsv が無い：' + rp);
  const rj = new Set(fs.readFileSync(rp, 'utf8').split('\n').slice(1).filter(l => l.trim()).map(l => l.split('\t')[0]));
  for (const d of drop) if (!rj.has(d)) throw new Error('STOP 上書きの表で外した文面が門に落ちた文面の表に無い：' + d);
  return { M: M.filter(m => !rj.has(m.meaningId)), V: V.filter(v => !rj.has(v.variantId) && !drop.has(v.variantId)), rejected: rj.size, overlay: OV.length, drop: [...drop].sort(), rejPath: rp }; };
const E1 = `(() => { const P = new WeakMap(), st = { rows: 0, noSnap: 0, bad: 0, byField: {}, ex: [], err: 0 }; globalThis.__PRG1_E1 = st;
  const fe = finalEvidence; finalEvidence = function (r) { const out = fe.apply(this, arguments); try { const s0 = r && r.st; if (Array.isArray(out) && s0 && s0.cnt && s0.F && s0.F.T && s0.b && s0.p) { const sn = { pa: s0.pa, n: (s0.cnt.n | 0) + 1, before: [s0.cnt.b, s0.cnt.s], mask: s0.bit, outs: s0.outs, diff: s0.diff, inn: s0.inn, bt: +s0.bottom, side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id, style0: s0.prof ? s0.prof.main : null }; for (const x of out) if (x && typeof x === 'object') P.set(x, sn); } } catch (e) { st.err++; } return out; };
  const fc = finalCommit; finalCommit = function (s1, q) { const ret = fc.apply(this, arguments); try { const t = q && q.final1035; if (t && Array.isArray(t.reason) && t.reason.length) { st.rows++; const sn = P.get(t.reason[0]); if (!sn) st.noSnap++; else { let b = false; for (const k of Object.keys(sn)) { const tv = k === 'style0' ? (Array.isArray(t.style) ? t.style[0] : null) : t[k]; if (JSON.stringify(sn[k]) !== JSON.stringify(tv)) { st.byField[k] = (st.byField[k] || 0) + 1; b = true; if (st.ex.length < 6) st.ex.push({ id: t.id, k, snap: sn[k], rec: tv }); } } if (b) st.bad++; } } } catch (e) { st.err++; } return ret; };
  return 'ok'; })()`;
const CHK = `window.__prg1chk = function (N, key) {
  const SKIP_TPL = ['XBAT-09-3', 'XGAME-02-3', 'XRUN-02-3', 'XRUN-10-3', 'UMPIRE-02-2', 'HISTORY-05-2', 'WEAK-01-2', 'XPITCH-06-2', 'XSAFE-05-2', 'XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13'];   // 道具の側の一覧（エンジンの一覧を読まない）
  const g = (N.S.ai1035.recent || []).find(x => x && x.key === key); if (!g) return null;
  const D = window.__PRG1_DICT, X = prg2Index(), M = prg2Game(g, 'select'), pname = id => { const p = N && N.L && N.L.players && N.L.players[id]; return p ? p.n : undefined; };
  const o = { rows: 0, reasons: 0, noOut: 0, a: 0, b: 0, bN: 0, c: { pitch: [0, 0], zone: [0, 0], pitcher: [0, 0] }, cEx: [], center: { slot: 0, words: 0, rows: 0, zone4Slot: 0 }, cls: { exc: 0, excRows: 0, excReasons: 0, phase: 0 }, ex: [],
    nw: { n: 0, nR: 0, nM: 0, nS: 0, nO: 0, sRuleBad: 0, sMainBad: 0, reqBad: 0, ruleBad: 0, anchorBad: 0, phaseBad: 0, mReqBad: 0, fbBad: 0, vfbBad: 0, onceBad: 0, mutexBad: 0, unknown: 0, slotT: [0, 0], slotRow: [0, 0], slotBy: {}, center: 0, keptInView: 0, badV: {}, ex: [] },
    ia: { rows: 0, engOnly: {}, iaOnly: {}, engOnlyRows: 0, ex: [] }, fired: { v: {}, m: {}, fb: {}, cond: {} }, skipSel: 0,
    p5: { shown: 0, e: [0, 0], eNoPrev: 0, eSide: [0, 0], eSideNoPrev: 0, f: [0, 0], fAtom: 0, fDirect: 0, fOnly: 0, fW: { sel: 0, pitch: 0, zone: 0 }, g2: [0, 0], gFork: [0, 0], forkPitch: 0, skip: 0, slots: 0, hide: 0, recShown: 0, hZ: [0, 0], hT: [0, 0], hS: [0, 0], hD: [0, 0], hF: [0, 0], hW: [0, 0], p1: [0, 0], p2: [0, 0], p3: [0, 0], p4: [0, 0], p5: [0, 0], pExc: [0, 0], hNoPrev: 0, lfReasons: 0, lfNew: 0, lfRec: 0, lfOld: 0, lfXseq: 0, ex: [], ...${JSON.stringify(P5D46)} } };
  const cen = s => { try { return lvCourse(4, s); } catch (e) { return null; } };
  // D46：行の事実の別の実装（CX_SRC）・P5 (p6)〜(p12)（D46_SRC）・前の球を読む条件（Node が表から渡す）・上書きの表の drop（Node が辞書から渡す）
  const CXF = ${CX_SRC}, D46 = ${D46_SRC};
  const LASTC = new Set(window.__PRG1_LASTC || []); if (!LASTC.size) throw new Error('STOP 前の球を読む条件の表が無い（__PRG1_LASTC）');
  const LASTCR = new Set(FINAL_RULES.filter(r => Array.isArray(r[4]) && r[4].some(c => LASTC.has(c))).map(r => r[0])), DROP = new Set(window.__PRG1_DROP || []);
  const PREV_A = new Set(['prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'prevMissed', 'samePrevTake2']);
  const PREV_W = /前の球|前球|直前|1球前|一球前|ひとつ前|一つ前|1つ前|前の投球|前の1球|前の一球|さっきの球|先ほどの球|見せたあと|見せた後|見せておいた|続いている|続けて|見せた[^。]{0,12}(?:あと|後)|見せてから/;
  // ---- この道具の中の別の実装：差し込みの読みもどし・行の欄の値・事実の原子 ----
  const esc = s => String(s).replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
  const RX = new Map(), capt = (tid, ttext, text) => { let c = RX.get(tid); if (!c) { let re = '', i = 0; const keys = [], seen = new Map();
      for (const m of ttext.matchAll(/\\{(\\w+)\\}/g)) { re += esc(ttext.slice(i, m.index)); const k = m[1]; if (seen.has(k)) re += '\\\\' + seen.get(k); else { keys.push(k); seen.set(k, keys.length); re += '(.+?)'; } i = m.index + m[0].length; }
      c = { re: new RegExp('^' + re + esc(ttext.slice(i)) + '$'), keys }; RX.set(tid, c); }
    const m = c.re.exec(String(text)); if (!m) return null; const lab = {}; c.keys.forEach((k, j) => { lab[k] = m[j + 1]; }); return lab; };
  const RUN = { 1: '一塁', 2: '二塁', 3: '一・二塁', 4: '三塁', 5: '一・三塁', 6: '二・三塁', 7: '満塁' }, OUTS = ['無死', '一死', '二死'];
  const rowVal = x => { const v = {}, bf = x.before; if (Array.isArray(bf) && (bf[0] || bf[1])) v.count = bf[0] + 'ボール' + bf[1] + 'ストライク';
    if (OUTS[x.outs]) v.outs = OUTS[x.outs]; if (RUN[x.mask]) v.runners = RUN[x.mask]; if (x.inn >= 1) v.inning = x.inn + '回' + (x.bt ? '裏' : '表');
    if (Array.isArray(x.ag)) { v.agPitch = PT_N[x.ag[0]]; try { v.agZone = lvCourse(x.ag[1], x.side); } catch (e) { } } return v; };
  const nm = (z, s) => { try { return String(lvCourse(z, s) || ''); } catch (e) { return ''; } };
  const IA = (x, P1, P2, LT) => { const A = new Set(), bf = x.before;
    if (Array.isArray(bf) && Number.isInteger(bf[0]) && Number.isInteger(bf[1])) { const b = bf[0], s = bf[1]; A.add('cnt=' + b + '-' + s); if (s === 2) A.add('two'); if (b === 3) A.add('three'); if (s > b) A.add('ahead'); if (b > s) A.add('behind'); }
    if (x.n === 1) A.add('first');
    if (Number.isInteger(x.mask)) { if (x.mask & 1) A.add('r1'); if (x.mask & 2) A.add('r2'); if (x.mask & 4) A.add('r3'); if (x.mask === 7) A.add('loaded'); if ((x.mask & 1) && x.outs < 2) A.add('dpPossible'); }
    if (Number.isInteger(x.outs)) A.add('outs=' + x.outs);
    if (x.inn >= 7) { A.add('late'); if (Number.isFinite(x.diff) && Math.abs(x.diff) <= 2) A.add('close'); }
    if (x.diff === 0) A.add('tie'); if (x.diff >= 3) A.add('big');
    if (P1 && P1.n === x.n - 1 && Array.isArray(P1.actual)) { const z = P1.actual[1], t = P1.actual[0], w = nm(z, P1.side);
      if (t) A.add('prevType=' + t); if (/高め/.test(w)) A.add('prevHigh'); if (/低め/.test(w)) A.add('prevLow');
      if (P1.side === x.side) { if (/内角/.test(w)) A.add('prevInner'); if (/外角/.test(w)) A.add('prevOuter'); }
      if (typeof P1.k === 'string' && P1.k) A.add('prevResult=' + P1.k); if (Array.isArray(P1.ag) && z !== P1.ag[1]) A.add('prevMissed');
      if (P2 && P2.n === x.n - 2 && Array.isArray(P2.actual) && P1.k === 'ball' && P2.k === 'ball' && t && t === P2.actual[0] && z === P2.actual[1] && /ボール/.test(w)) A.add('samePrevTake2'); }
    if (LT) { if (LT.b !== x.b) A.add('newBatter'); if (LT.p !== x.p) A.add('newPitcher'); }
    if (Number.isInteger(x.reject)) { A.add('reject=' + x.reject); if (x.reject === 2) A.add('maxRounds');
      if (x.reject >= 1 && Array.isArray(x.req) && Array.isArray(x.ag)) { if (x.req[0] === x.ag[0] && x.req[1] === x.ag[1]) A.add('kept'); else if (x.req[1] === x.ag[1]) A.add('pitchOnly'); else if (x.req[0] === x.ag[0]) A.add('zoneOnly'); } }
    if (Array.isArray(x.style) && Number.isInteger(x.style[0]) && x.style[0] >= 0 && x.style[0] <= 13) A.add('cStyle=' + x.style[0]);   // PRG-2：捕手の主の型
    if (Array.isArray(x.req) && Number.isInteger(x.req[1])) { const w = nm(x.req[1], x.side); if (/高め/.test(w)) A.add('reqHigh'); if (/低め/.test(w)) A.add('reqLow'); if (/内角/.test(w)) A.add('reqInner'); if (/外角/.test(w)) A.add('reqOuter'); }   // D42：要求のコースの区分
    return A; };
  // D42：P5(e)(f)(g) の語（門 版7 の語。数えるときは否定の「球種を変えず」「コースを変えず」も変える語に数えない）と帯
  const HRX = /別の高さ|高さを変え(?!ず)|高さの異なる|高さの違う|高さの違い|高さをずら(?!さ)/, SRX = /反対側|逆側|逆サイド|反対のコース/;
  const LASTR = new Set(FINAL_RULES.filter(r => Array.isArray(r[4]) && r[4].includes('last')).map(r => r[0])), PTNR = Object.values(PT_N).join('|');
  const HCL = [[/(?:前の球|直前)[^。]*(?:コースを変え(?!ず)|別のコース|コースを移)/, 'hZ', (pz, tz) => pz == null || !Number.isInteger(tz) || pz === tz],
    [new RegExp('前の球で[^。]*(?:取った|された|なった)(?:' + PTNR + ')'), 'hT', (pz, tz, pt, tt) => !pt || !tt || pt !== tt],
    [/(?:前の球|直前)[^。]*(?:同じ速度帯|速度帯の近い|速度帯は近い|速度帯[をは](?:大きく変え(?:ない|ず)|ほぼ保))/, 'hS', (pz, tz, pt, tt, sp) => sp(pt, tt) !== true],
    [/(?:前の球|直前)[^。]*速度帯の(?:異なる|違う|ちがう)/, 'hD', (pz, tz, pt, tt, sp) => sp(pt, tt) !== false]];
  const spd = (a, b) => a && b && PT_M[a] && PT_M[b] ? Math.abs(PT_M[a][0] - PT_M[b][0]) <= 5 : null;
  const AGR = [[/別の候補|別候補|選び直|見直した/, 'sel'], [/球種を変え(?!ず)|球種だけ/, 'pitch'], [/コースを変え(?!ず)|コースだけ/, 'zone']], TWO_RX = /早めに追い込|追い込みにいく|追い込みに行く/, FORK_RX = /代わりにフォーク/, FINSAME = new Set(['TAN-01', 'TAN-11', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3', 'TSU-13']), FINDIFF = new Set(['TSU-01', 'NIS-01', 'TAN-05']);
  // D45：P5 (p1)〜(p5) の語と表（エンジンの表を読まない。道具の側の一覧）
  const P1_TRAJ = /似た軌道|同じような軌道|同じ軌道|軌道が[^。]*?重な|軌道を途中まで|途中まで[^。]*?軌道/, P1_PREV = /前の球|直前|1球前|一球前|ひとつ前の球|一つ前の球|その球|前球/;
  const P2_DIR = /異なる変化方向|変化の向きが(?:違|異|ちが)|変化方向の(?:違|異|ちが)|変化の向きの(?:違|異|ちが)/, P3_BALL = /ボール(?:が|球が)?先行/, P4_FIN = /第二の決め球/, P4_FINP = new RegExp('第二の決め球(?:' + PTNR + ')');
  const brkDeg = t => { const m = t && PT_M[t]; return m && (Math.abs(m[1]) + Math.abs(m[2]) > 0) ? Math.atan2(m[1], m[2]) * 180 / Math.PI : null; };
  const P5_EXCL = new Set(['XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13', 'R.seq_tunnel_pair/1', 'R.seq_tunnel_pair/2', 'R.seq_tunnel_pair/3', 'R.seq_tunnel_pair/4', 'R.seq_tunnel_pair/101', 'R.seq_tunnel_pair/102', 'R.seq_tunnel_pair/103',
    'S.hid_recover/3', 'R.read_low/201', 'R.pitch_fork_high_avoid/201', 'R.seq_same_zone_new_shape/21', 'S.tan_samecount/1', 'R.two_ball_zone/102', 'R.agree_reject_risky/101', 'R.agree_reject_risky/102']);
  const vb = (z, s) => { const w = nm(z, s); return /高め/.test(w) ? 'H' : /低め/.test(w) ? 'L' : 'M'; }, hb = (z, s) => { const w = nm(z, s); return /内角/.test(w) ? 'I' : /外角/.test(w) ? 'O' : 'C'; };
  const snapE = r => r ? { t: Array.isArray(r.actual) ? r.actual[0] || null : null, z: Array.isArray(r.actual) && Number.isFinite(r.actual[1]) ? r.actual[1] : null, k: typeof r.k === 'string' ? r.k : null, az: Array.isArray(r.ag) && Number.isFinite(r.ag[1]) ? r.ag[1] : null } : null;
  const TT = D.tplText, VV = D.vars, MM = D.means;
  // D46 の追記 8：FINL＝この球で打ち取る・決めるの語、FINO＝規則の 1035 の文面にある終わりの語（規則の意味の支え）。finSup は規則ごとに 1 回だけ読む
  // 追記 9（審査 5 回目の軽 4。試験の前・厳しくする向き）：FINL を下調べの語とそろえて広げ（打ち取る・仕留める・打ち取れ・早め／早いの決着・決着を狙う）、打ち消しの句（〜のは難しい）は FINL の前に取りのぞく。
  //   支え（finSup）は規則ごとの表 FIN_RULES（1035 の文面が、この球で打ち取る・決める・アウトを取る、または布石をやめて決める、と言う 20 規則だけ）。語の表 FINO（「で勝負する」「へ移行する」や文脈を見ない「打ち取」をふくむ）はやめた
  const FINL = /打ち取りにいく|打ち取りに行|打ち取る|打ち取れ|仕留めにいく|仕留める|決めにいく|決めに行|決めにかか|決着をつけ|勝負を決め|早期決着|早めに決着|早めの決着|早い決着|決着を狙/, FINNEG = /(打ち取る|仕留める|決めにいく|決めに行く)のは難しい/g;
  const FIN_RULES = new Set(['abe_01_finish_shortcut', 'abe_02_edge_attack', 'abe_32_attack_control', 'abe_finish', 'aik_count_switch_02', 'big_lead', 'count_02_edge_finish', 'fatigue_count', 'joh_02_no_center', 'low_ground', 'no_out_efficiency', 'outside_contact', 'run_first_twoouts', 'sat_probe_value_limit', 'score_lead_three_empty', 'seq_setup_no_extra_pitch', 'tan_finish', 'tan_no_setup_high_leverage', 'two_out_batter', 'yan_twoout_no_dp']);
  const finSup = code => FIN_RULES.has(code);
  // D46：前の球を言う新しい文面（requires か意味の requires に前の球の原子、または文に前の球の語。道具の側の語の表）
  const prevClaimV = (id, vt) => { const V = VV[id]; if (!V) return false; const Mi = MM[V.meaningId], rq = [...V.req, ...(Mi ? Mi.req : [])];
    return rq.some(t => /^prev(?:Type|Result)=/.test(t) || PREV_A.has(t)) || PREV_W.test(V.text) || PREV_W.test(String(vt || '')); };
  // D46：P5 (p6)〜(p12) を 1 つの文に当てて数える。exc＝例外の行の記録の文（x5 が excBy にも数える）
  const d46c = (vt, x, cx, tT, tpl, x5) => { const r = D46(vt, { q1: cx ? cx.p1 : null, q2: cx ? cx.p2 : null, side: x.side, tT, relFirst: !!(cx && cx.relFirst), priorSame: cx ? cx.priorSame : null, first: !!(cx && cx.first), tpl });
    for (const k of r.n) o.p5[k][0]++;
    for (const k of r.bad) { o.p5[k][1]++; x5(k, { p1: cx ? cx.p1 : null, p2: cx ? cx.p2 : null, rel: cx ? cx.relFirst : null, prior: cx ? cx.priorSame : null, first: cx ? cx.first : null, to: tT }); }
    for (const k of r.info) { if (k === 'i12sN') o.p5.i12s[0]++; else if (k === 'i12sBad') o.p5.i12s[1]++; else o.p5[k]++; }
    return r.bad.length; };
  const viewO = { ...g, rows: [] }, viewN = { ...g, rows: [] }, pa = new Map(), lt = new Map(), CXA = CXF(g.rows); let gi = -1;
  for (const x of g.rows) {
    gi++; const cx = x ? CXA[gi] : null;
    if (!x) { viewO.rows.push(x); viewN.rows.push(x); continue; }
    const P = pa.get(x.team), same = P && P.pa === x.pa ? P.a : [], P1 = same[same.length - 1] || null, P2 = same[same.length - 2] || null, LT = lt.get(x.team) || null;
    const ia = IA(x, P1, P2, LT);
    // エンジンの原子（同じ行・同じ前の球をエンジンの関数に渡した物）と照らす
    try { const ea = prg2Atoms(x, snapE(P1), snapE(P2), LT ? { b: LT.b, p: LT.p } : null); o.ia.rows++; let bad = false;
      for (const t of ea) { if (t.startsWith('src=')) continue; if (!ia.has(t)) { o.ia.engOnly[t] = (o.ia.engOnly[t] || 0) + 1; bad = true; } }
      for (const t of ia) if (!ea.has(t)) o.ia.iaOnly[t] = (o.ia.iaOnly[t] || 0) + 1;
      if (bad) { o.ia.engOnlyRows++; o.ia.ex.length < 10 && o.ia.ex.push({ id: x.id, eng: [...ea].filter(t => !ia.has(t)) }); } } catch (e) { o.ia.err = (o.ia.err || 0) + 1; }
    const rs = Array.isArray(x.reason) ? x.reason : [], R = M.res.get(String(x.id)), out = R ? R.out : [];
    o.rows++; const ro = [], rn = [], usedM = new Set(), rv = rowVal(x);
    if (x.exception) { o.cls.excRows++; if (out.length) o.cls.exc++;
      // 例外の球（計画 §10 D15）：PRG2 の出力 0 が決まり。出力が無ければ理由ごとの確かめは飛ばし（記録の文のまま出る）、数だけ別に数える
      if (!out.length) { o.cls.excReasons += rs.length; viewO.rows.push(x); viewN.rows.push(x);
        // D45 の組み立ての前の審査（指摘 3）：例外の行は記録の文のまま出る（D15）。その記録の文も (p1)〜(p5) の線に数える（線から外さない）。例外の行の分は pExc にも別に書く
        { const pk = P1 && P1.n === x.n - 1 && Array.isArray(P1.actual) ? P1 : null;
          rs.forEach((r, j) => { const vt = r && typeof r.text === 'string' ? r.text : '', ph = r && r.phase === 'agreement' ? 'agreement' : 'request', tT = ph === 'agreement' ? (Array.isArray(x.ag) ? x.ag[0] : null) : (Array.isArray(x.req) ? x.req[0] : null);
            const x5 = (k, e) => { o.p5.excBy[k] = (o.p5.excBy[k] || 0) + 1; o.p5.ex.length < 30 && o.p5.ex.push({ k, id: x.id, j, v: r && r.template, exc: x.exception, t: vt.slice(0, 60), ...e }); }; let bad = 0; o.p5.pExc[0]++;   // D46：excBy＝例外の行の食いちがいの照らしごとの数
            if (P1_TRAJ.test(vt)) { o.p5.p1[0]++; if (P1_PREV.test(vt)) { o.p5.p1[1]++; bad++; x5('p1', {}); } }
            if (P2_DIR.test(vt)) { o.p5.p2[0]++; const a = brkDeg('ch'), b = brkDeg(tT), okB = !!pk && pk.actual[0] === 'ch' && !pk.forced && a != null && b != null && Math.abs(a - b) >= 45; if (!okB) { o.p5.p2[1]++; bad++; x5('p2', { prev: pk ? pk.actual : null, forced: pk ? !!pk.forced : null, to: tT }); } }
            if (P3_BALL.test(vt)) { o.p5.p3[0]++; const bf = Array.isArray(x.before) ? x.before : null; if (!bf || !(Number(bf[0]) > Number(bf[1]))) { o.p5.p3[1]++; bad++; x5('p3', { before: bf }); } }
            if (P4_FIN.test(vt)) { o.p5.p4[0]++; if (P4_FINP.test(vt) || (r && r.template === 'TSU-13')) { o.p5.p4[1]++; bad++; x5('p4', {}); } }
            o.p5.p5[0]++; if (r && P5_EXCL.has(String(r.template))) { o.p5.p5[1]++; bad++; x5('p5', { tpl: r.template, exc: true }); }
            bad += d46c(vt, x, cx, tT, r ? String(r.template) : '', x5);   // D46：例外の行の記録の文も (p6)〜(p12) の線に数える
            if (bad) o.p5.pExc[1]++; }); }
        if (same.length && P.pa === x.pa) { same.push(x); if (same.length > 2) same.shift(); } else pa.set(x.team, { pa: x.pa, a: [x] }); lt.set(x.team, x); continue; } }
    const manual = (x.req && x.req[1] === 4) || (x.ag && x.ag[1] === 4);   // D30（P15 の7）：名前は manual だが、要求か合意が区画 4 の球（監督の指定ではない。監督の指定・手動は例外の球で cls.exc に数える）
    rs.forEach((r, j) => {
      o.reasons++; const y = out[j];
      { const rph = r.phase === 'agreement' ? 'agreement' : 'request', okV = V5 => V5 && V5.req.every(t => ia.has(t)) && !V5.fb.some(t => ia.has(t));   // D42：条件が成り立った回数（別の実装の原子・TSV の辞書）
        for (const V0 of X.newR.get('R.' + r.code) || []) if (okV(VV[V0.id])) o.fired.cond[V0.id] = (o.fired.cond[V0.id] || 0) + 1;
        for (const M0 of X.anchor.get(r.code) || []) { const Mi = MM[M0.id]; if (!Mi || (Mi.phase === 'agreement' ? 'agreement' : 'request') !== rph || !Mi.req.every(t => ia.has(t)) || Mi.fb.some(t => ia.has(t))) continue;
          for (const V0 of M0.vars) if (okV(VV[V0.id])) o.fired.cond[V0.id] = (o.fired.cond[V0.id] || 0) + 1; } }
      const c0 = { ...r }; const d = CI4_DEEP.get(r); if (d) CI4_DEEP.set(c0, d); ro.push(c0);
      const isNew = !!(y && VV[y.variantId]);
      const c1 = isNew ? { ...r } : { ...r, text: y ? y.text : r.text, template: y ? y.variantId : r.template }; if (d) CI4_DEEP.set(c1, d); rn.push(c1);
      if (isNew) o.nw.keptInView++;
      if (!y) { o.noOut++; o.ex.length < 20 && o.ex.push({ k: 'noOut', id: x.id, j }); return; }
      // D42：P5(e)(f)(g)。表示された文（y.text。記録の文にもどった物もふくむ）
      { const vt = String(y.text || ''), ph = y.phase === 'agreement' ? 'agreement' : 'request', V5 = isNew ? VV[y.variantId] : null, vq = V5 ? V5.req : [], x5 = (k, e) => { o.p5.ex.length < 30 && o.p5.ex.push({ k, id: x.id, j, v: y.variantId, t: vt.slice(0, 60), ...e }); };
        o.p5.shown++; if (!y.ok && !y.hidden && y.why === 'skip') o.p5.skip++; if (!y.ok && !y.hidden && y.why === 'slots') o.p5.slots++;   // 追記 7（審査 3 回目の軽 5）：skip・slots は記録の文にもどった数なので、断りの文の行（hidden）を除く
        // D46 の追記 6（審査 2 回目の重 1）：hide＝断りの文の数、recShown＝候補が全部外れた行（skip）で記録の文が出た数（線 0）
        if (y.hidden) { o.p5.hide++; const hk = String(y.why) + ':' + String(y.hc || '?'); o.p5.hideBy[hk] = (o.p5.hideBy[hk] || 0) + 1; } else if (!y.ok && y.why === 'skip') { o.p5.recShown++; x5('recShown', { tpl: r.template }); }
        // D46 の追記 8（審査 4 回目の中 1 の直し案。試験の前・厳しくする向き）：「この球で打ち取る・決める」の語（FINL）と、同じ球の 1035 の打席の計画（行の plan.intent）の照らし。
        //   fin＝[表示した新しい文面で FINL に当たる数, そのうち計画が「布石」で、規則が FIN_RULES（追記 9。追記 8 は 1035 の文面の終わりの語 FINO）に無い数（線 0。規則の意味にも計画にも支えの無い終わりの主張）]
        //   finAll＝FINL に当たる文（既存の文面・記録の文をふくむ）が計画「布石」の行に出た数（線の外。1035 自身の文面も出すので報告に書く）・finNoPlan＝新しい文面で FINL に当たり、行に plan.intent が無い数（照らせない。報告に書く）
        if (!y.hidden && FINL.test(String(vt).replace(FINNEG, ''))) { const pi = x.plan && typeof x.plan.intent === 'string' ? x.plan.intent : null; if (pi === '布石') o.p5.finAll++;
          if (isNew) { o.p5.fin[0]++; if (pi == null) o.p5.finNoPlan++; else if (pi === '布石' && !finSup(r.code)) { o.p5.fin[1]++; x5('fin', { code: r.code, plan: pi, before: x.before }); } } }
        const tz = ph === 'agreement' ? (Array.isArray(x.ag) ? x.ag[1] : null) : (Array.isArray(x.req) ? x.req[1] : null), pz = P1 && P1.n === x.n - 1 && Array.isArray(P1.actual) && Number.isInteger(P1.actual[1]) ? P1.actual[1] : null;
        if (HRX.test(vt)) { o.p5.e[0]++; const pb = pz != null ? vb(pz, P1.side) : (vq.includes('prevHigh') ? 'H' : vq.includes('prevLow') ? 'L' : null);
          if (pb == null) o.p5.eNoPrev++; else if (Number.isInteger(tz) && pb === vb(tz, x.side)) { o.p5.e[1]++; x5('e', { prev: pz, to: tz, band: pb }); } }
        if (SRX.test(vt)) { o.p5.eSide[0]++; const pb = pz != null && P1.side === x.side ? hb(pz, P1.side) : (vq.includes('prevInner') ? 'I' : vq.includes('prevOuter') ? 'O' : null);
          if (pb == null) o.p5.eSideNoPrev++; else if (Number.isInteger(tz) && pb === hb(tz, x.side)) { o.p5.eSide[1]++; x5('eSide', { prev: pz, to: tz, band: pb }); } }
        if (ph === 'agreement' && Array.isArray(x.req) && Array.isArray(x.ag)) { o.p5.f[0]++; const sp_ = x.req[0] === x.ag[0], sz_ = x.req[1] === x.ag[1]; let bad = false;
          for (const [rx, k] of AGR) { if (!rx.test(vt)) continue; o.p5.fW[k]++;
            const atom = k === 'sel' ? ia.has('kept') : k === 'pitch' ? (ia.has('kept') || ia.has('zoneOnly')) : (ia.has('kept') || ia.has('pitchOnly'));   // D40 の定義（首振りのあとの原子）
            const dir = k === 'sel' ? (sp_ && sz_) : k === 'pitch' ? sp_ : sz_;   // D42 の足し：首振りの数によらず要求と合意を直に比べる
            const only = (k === 'pitch' && /球種だけ/.test(vt) && !sz_) || (k === 'zone' && /コースだけ/.test(vt) && !sp_);   // D42 の足し：「だけ」はもう一方が変わっていない
            if (atom) o.p5.fAtom++; if (dir) o.p5.fDirect++; if (only) o.p5.fOnly++; if (atom || dir || only) { bad = true; x5('f', { k, req: x.req, ag: x.ag, reject: x.reject }); } }
          if (bad) o.p5.f[1]++; }
        if (ia.has('two')) { o.p5.g2[0]++; if (TWO_RX.test(vt)) { o.p5.g2[1]++; x5('g2', {}); } }
        if (/フォーク/.test(vt)) { o.p5.gFork[0]++; if (FORK_RX.test(vt)) { o.p5.gFork[1]++; x5('gFork', {}); } }
        if (Array.isArray(x.req) && PT_N[x.req[0]] === 'フォーク') o.p5.forkPitch++;
        // D44 の追記：P5 hF。表示した文が TAN-01・TAN-11・XSEQ-10-1〜3 で、{finishPitch} の名が要求の球種の名と同じ（「次のストレートを生かすために先に異なる軌道（この球もストレート）」の形）
        if (FINSAME.has(String(y.variantId))) { o.p5.hF[0]++; const T5 = X.tpl.get(String(y.variantId)), l5 = T5 ? prg2Capture(T5, vt) : null, rn = Array.isArray(x.req) ? PT_N[x.req[0]] : null;
          if (!l5 || l5.finishPitch == null || rn == null || l5.finishPitch === rn) { o.p5.hF[1]++; x5('hF', { fin: l5 ? l5.finishPitch : null, req: x.req }); } }
        // D44 の追記 2：P5 hW。表示した文が TSU-01・NIS-01・TAN-05（決め球 {finishPitch} を言う記録の文）で、{finishPitch} の名が要求の球種の名と違う、または照らせない＝食いちがい（O57zh4d の P15 の指摘 1）
        if (FINDIFF.has(String(y.variantId))) { o.p5.hW[0]++; const T6 = X.tpl.get(String(y.variantId)), l6 = T6 ? prg2Capture(T6, vt) : null, rw = Array.isArray(x.req) ? PT_N[x.req[0]] : null;
          if (!l6 || l6.finishPitch == null || rw == null || l6.finishPitch !== rw) { o.p5.hW[1]++; x5('hW', { fin: l6 ? l6.finishPitch : null, req: x.req }); } }
        // D45：P5 (p1)〜(p5)
        { const pk = P1 && P1.n === x.n - 1 && Array.isArray(P1.actual) ? P1 : null, tT = ph === 'agreement' ? (Array.isArray(x.ag) ? x.ag[0] : null) : (Array.isArray(x.req) ? x.req[0] : null);
          if (P1_TRAJ.test(vt)) { o.p5.p1[0]++; if (P1_PREV.test(vt)) { o.p5.p1[1]++; x5('p1', {}); } }
          if (P2_DIR.test(vt)) { o.p5.p2[0]++; const a = brkDeg('ch'), b = brkDeg(tT), okB = !!pk && pk.actual[0] === 'ch' && !pk.forced && a != null && b != null && Math.abs(a - b) >= 45; if (!okB) { o.p5.p2[1]++; x5('p2', { prev: pk ? pk.actual : null, forced: pk ? !!pk.forced : null, to: tT }); } }
          if (P3_BALL.test(vt)) { o.p5.p3[0]++; const bf = Array.isArray(x.before) ? x.before : null; if (!bf || !(Number(bf[0]) > Number(bf[1]))) { o.p5.p3[1]++; x5('p3', { before: bf }); } }
          if (P4_FIN.test(vt)) { o.p5.p4[0]++; if (P4_FINP.test(vt) || (y.ok && y.variantId === 'TSU-13')) { o.p5.p4[1]++; x5('p4', {}); } }
          o.p5.p5[0]++; if ((y.ok && P5_EXCL.has(String(y.variantId))) || (!y.ok && P5_EXCL.has(String(r.template)))) { o.p5.p5[1]++; x5('p5', { tpl: r.template, ok: !!y.ok, why: y.why }); }
          // D46：P5 (p6)〜(p12)（表示した文。記録の文にもどった物は記録の文面で TAN-14 を見る）と p5d（上書きの表で外した文面が選ばれた）
          d46c(vt, x, cx, tT, y.ok ? String(y.variantId) : String(r.template), x5);
          o.p5.p5d[0]++; if (y.ok && DROP.has(String(y.variantId))) { o.p5.p5d[1]++; x5('p5d', { v: y.variantId }); } }
        // D43 の追記 2：P5(h)
        { const pk = P1 && P1.n === x.n - 1 && Array.isArray(P1.actual) ? P1 : null, pzz = pk && Number.isInteger(pk.actual[1]) ? pk.actual[1] : null, ptt = pk ? pk.actual[0] || null : null;
          const tT = ph === 'agreement' ? (Array.isArray(x.ag) ? x.ag[0] : null) : (Array.isArray(x.req) ? x.req[0] : null);
          for (const [rx, k, badF] of HCL) if (rx.test(vt)) { o.p5[k][0]++; if (!pk) o.p5.hNoPrev++; if (badF(pzz, tz, ptt, tT, spd)) { o.p5[k][1]++; x5(k, { prev: pk ? pk.actual : null, to: [tT, tz], forced: pk ? !!pk.forced : null }); } }
          if (pk && pk.forced && LASTR.has(r.code)) { o.p5.lfReasons++; if (isNew) { o.p5.lfNew++; x5('lfNew', { code: r.code }); } else if (y.hidden) o.p5.lfHide++; else if (!y.ok) o.p5.lfRec++; else o.p5.lfOld++; if (/^XSEQ-/.test(String(r.template))) o.p5.lfXseq++; }
          // D46 の (C)：要件に前の球を読む条件（表の 52 条件）を持つ規則で、表示の前の球が指定の球の行。lfNew2p＝前の球を言う新しい文面が出た数（D46 の追記 1 の lastDep が外す物）
          if (pk && pk.forced && LASTCR.has(r.code)) { o.p5.lfReasons2++; if (isNew) { o.p5.lfNew2++; if (prevClaimV(y.variantId, vt)) { o.p5.lfNew2p++; x5('lfNew2p', { code: r.code, v: y.variantId }); } } else if (y.hidden) o.p5.lfHide2++; else if (!y.ok) o.p5.lfRec2++; else o.p5.lfOld2++; } } }
      if (y.ok && SKIP_TPL.includes(y.variantId)) { o.skipSel++; o.ex.length < 20 && o.ex.push({ k: 'skipSel', id: x.id, j, v: y.variantId }); }   // 選ばない既存の文面（計画 §10 D16）が選ばれた数。0 が決まり
      if (y.ok) { o.fired.v[y.variantId] = (o.fired.v[y.variantId] || 0) + 1; o.fired.m[y.meaningId] = (o.fired.m[y.meaningId] || 0) + 1; } else o.fired.fb[y.why] = (o.fired.fb[y.why] || 0) + 1;
      if ((y.phase === 'agreement') !== (r.phase === 'agreement')) o.cls.phase++;
      const ex = (k, e) => { o.nw.badV[y.variantId] = (o.nw.badV[y.variantId] || 0) + 1; o.nw.ex.length < 30 && o.nw.ex.push({ k, id: x.id, j, v: y.variantId, ...e }); };   // badV：新しい文面ごとの確かめの不成立（発火確認済みから除く）
      // 意味の照らし（a）：既存の文面は記録の規則の R.。新しい文面は下で別に見る
      if (!isNew) { if (y.meaningId !== 'R.' + r.code) { o.a++; o.ex.length < 20 && o.ex.push({ k: 'a', id: x.id, j }); } }
      else {
        const V = VV[y.variantId]; o.nw.n++;
        if (V.meaningId !== y.meaningId) { o.nw.unknown++; ex('meaningId', { want: V.meaningId, got: y.meaningId }); }
        for (const t of V.req) if (!ia.has(t)) { o.nw.reqBad++; ex('req', { atom: t }); }
        for (const t of V.fb) if (ia.has(t)) { o.nw.vfbBad++; ex('vfb', { atom: t }); }   // D42：文面の forbids
        if (y.meaningId.startsWith('R.')) { o.nw.nR++; if (y.meaningId !== 'R.' + r.code) { o.nw.ruleBad++; ex('rule', { code: r.code }); } }
        else { o.nw.nM++; const Mi = MM[y.meaningId]; if (!Mi) { o.nw.unknown++; ex('noMeaning', {}); }
          else { if (!Mi.anchor.includes(r.code)) { o.nw.anchorBad++; ex('anchor', { code: r.code }); }
            if ((Mi.phase === 'agreement') !== (r.phase === 'agreement')) { o.nw.phaseBad++; ex('phase', {}); }
            for (const t of Mi.req) if (!ia.has(t)) { o.nw.mReqBad++; ex('mReq', { atom: t }); }
            // PRG-2：型の家族 S.（記録の規則の型＝意味の cStyle、記録の行の主の型＝意味の cStyle）・状況の家族 O. の数
            if (y.meaningId.startsWith('S.')) { o.nw.nS++; const cs = Mi.req.find(t => /^cStyle=\\d+$/.test(t)), k = cs ? Number(cs.slice(7)) : NaN, fr = FINAL_RULES.find(q => q[0] === r.code);
              if (!Number.isInteger(k) || !fr || fr[2] !== k) { o.nw.sRuleBad++; ex('sRule', { code: r.code, k }); }
              if (!Array.isArray(x.style) || x.style[0] !== k) { o.nw.sMainBad++; ex('sMain', { k, main: Array.isArray(x.style) ? x.style[0] : null }); } }
            if (y.meaningId.startsWith('O.')) o.nw.nO++;
            for (const t of Mi.fb) if (ia.has(t)) { o.nw.fbBad++; ex('fb', { atom: t }); }
            for (const u of usedM) if (Mi.mutex.includes(u) || (MM[u] && MM[u].mutex.includes(y.meaningId))) { o.nw.mutexBad++; ex('mutex', { with: u }); } } }
        if (!y.meaningId.startsWith('R.')) { if (usedM.has(y.meaningId)) { o.nw.onceBad++; ex('once', {}); } }
        // 差し込みの値
        const T0t = TT[r.template], l0 = T0t ? capt(r.template, T0t, r.text) : null, l1 = capt(y.variantId, V.text, y.text);
        if (!l1) { o.nw.slotT[1]++; ex('capt', {}); }
        else for (const [k, v] of Object.entries(l1)) {
          if (k in rv || ['count', 'outs', 'runners', 'inning', 'agPitch', 'agZone'].includes(k)) { o.nw.slotRow[0]++; if (rv[k] !== v) { o.nw.slotRow[1]++; o.nw.slotBy[k] = (o.nw.slotBy[k] || 0) + 1; ex('rowSlot', { k, got: v, want: rv[k] }); } }
          else { o.nw.slotT[0]++; if (!l0 || l0[k] !== v) { o.nw.slotT[1]++; o.nw.slotBy[k] = (o.nw.slotBy[k] || 0) + 1; ex('tplSlot', { k, got: v, want: l0 && l0[k] }); } } }
        if (/中央|真ん中/.test(y.text)) { o.nw.center++; ex('centerWord', {}); }
        if (l1 && (l1.zone === cen(x.side) || l1.agZone === cen(x.side)) && !manual) { o.nw.center++; ex('centerZone', {}); }
      }
      usedM.add(y.meaningId);
      // 既存の文面の差し込み（b）と、球種・コース・投手（c）・中央（PRG-0 と同じ。新しい文面の分は上で見た）
      if (isNew || !y.ok) return;
      const T0 = X.tpl.get(r.template), T1 = X.tpl.get(y.variantId);
      if (!T0 || !T1) return;
      const l0 = prg2Capture(T0, r.text), l1 = prg2Capture(T1, y.text); o.bN++;
      if (!l0 || !l1 || T1.slots.some(k => l1[k] !== l0[k])) { o.b++; o.ex.length < 20 && o.ex.push({ k: 'b', id: x.id, j, l0, l1 }); return; }
      if (r.ca) {
        if (l1.pitch != null) { o.c.pitch[0]++; if (l1.pitch !== PT_N[r.ca[0]]) { o.c.pitch[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'pitch', id: x.id, j, v: l1.pitch, want: PT_N[r.ca[0]] }); } }
        if (l1.zone != null) { o.c.zone[0]++; if (l1.zone !== lvCourse(r.ca[1], x.side)) { o.c.zone[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'zone', id: x.id, j, v: l1.zone, want: lvCourse(r.ca[1], x.side) }); } }
      }
      if (l1.pitcher != null) { o.c.pitcher[0]++; if (l1.pitcher !== pname(x.p)) { o.c.pitcher[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'pitcher', id: x.id, j, v: l1.pitcher, want: pname(x.p) }); } }
      if (l1.zone != null && l1.zone === cen(x.side)) { if (manual) o.center.zone4Slot++; else { o.center.slot++; o.ex.length < 20 && o.ex.push({ k: 'center', id: x.id, j }); } }
      if (/中央|真ん中/.test(y.text) && !/中央|真ん中/.test(r.text)) o.center.words++;
    });
    if (!manual) o.center.rows++;
    viewO.rows.push({ ...x, reason: ro }); viewN.rows.push({ ...x, reason: rn });
    if (same.length && P.pa === x.pa) { same.push(x); if (same.length > 2) same.shift(); } else pa.set(x.team, { pa: x.pa, a: [x] });
    lt.set(x.team, x);
  }
  const aud = v => { const A = ci4Audit({ S: { ai1035: { recent: [v] } }, L: N.L }, {}); const ck = {}; for (const c of A.checks) ck[c.id] = [c.n, c.fail, c.skip]; const cd = {}; for (const c of A.conds) cd[c.cond] = [c.n, c.fail, c.skip, c.deep, c.deepFail, c.deepSkip]; return { ck, cd, deep: A.deep || {} }; };
  o.d = { orig: aud(viewO), prg2: aud(viewN) };
  const MA = prg2Game(g, 'record'); let aN = 0, aBad = 0, aExc = 0;
  for (const x of g.rows) { if (!x) continue; const R = MA.res.get(String(x.id)); if (!R) continue; if (x.exception && !R.out.length) { aExc += (x.reason || []).length; continue; } (x.reason || []).forEach((r, j) => { const y = R.out[j]; aN++; if (!y || y.text !== r.text || y.variantId !== r.template) aBad++; }); }
  o.A = [aN, aBad]; o.Aexc = aExc;
  const rep = { win: PRG2_WIN, n: 0, prg2: 0, orig: 0, clPrg2: 0, clOrig: 0, excluded: 0, single: 0, singleRepPrg2: 0, singleRepOrig: 0, nearKeyPrg2: 0, nearKeyOrig: 0, nearFlag: 0, hideN: 0, hideRep: 0, ex: [] }, wins = new Map();   // D46 の追記 6：hideN・hideRep＝断りの文の数と、直前 8 行に同じ断りの文が出ていた数（候補が無い行なので single の中。報告に書く）
  const cl = s => String(s || '').split('。').map(t => t.trim()).filter(Boolean).sort().join('|');
  for (const x of g.rows) { if (!x) continue; const R = M.res.get(String(x.id)), out = R ? R.out : [], rs = Array.isArray(x.reason) ? x.reason : [];
    const w = wins.get(x.team) || { p: [], o: [], cp: [], co: [], kp: [], ko: [] }, hp = new Set(w.p.flat()), ho = new Set(w.o.flat()), hcp = new Set(w.cp.flat()), hco = new Set(w.co.flat()), hkp = new Set(w.kp.flat()), hko = new Set(w.ko.flat());
    out.forEach((y, j) => { const ot = rs[j] && typeof rs[j].text === 'string' ? rs[j].text : '';
      if (y.cand >= 2) { rep.n++; if (hp.has(y.text)) { rep.prg2++; rep.ex.length < 10 && rep.ex.push({ id: x.id, j, t: y.text.slice(0, 40), excl: y.excluded }); } if (ho.has(ot)) rep.orig++; if (hcp.has(cl(y.text))) rep.clPrg2++; if (hco.has(cl(ot))) rep.clOrig++; if (y.excluded) rep.excluded++;
        // 近い文の組の鍵（計画 §10 D18）：PRG2 の文面と 1035 の記録の文面のそれぞれで、直前8行に同じ組が出ていたか。nearFlag はモジュールの印
        if (hkp.has(prg2NK(y.variantId))) rep.nearKeyPrg2++; if (rs[j] && hko.has(prg2NK(rs[j].template))) rep.nearKeyOrig++; if (y.near) rep.nearFlag++; }
      else { rep.single++; if (hp.has(y.text)) rep.singleRepPrg2++; if (ho.has(ot)) rep.singleRepOrig++; if (y.hidden) { rep.hideN++; if (hp.has(y.text)) rep.hideRep++; } } });
    w.p.push(out.length ? out.map(y => y.text) : rs.map(r => r && typeof r.text === 'string' ? r.text : '')); w.o.push(rs.map(r => r && typeof r.text === 'string' ? r.text : '')); w.cp.push(out.map(y => cl(y.text))); w.co.push(rs.map(r => cl(r && r.text))); w.kp.push(out.length ? out.map(y => prg2NK(y.variantId)) : rs.map(r => prg2NK(r && r.template))); w.ko.push(rs.map(r => prg2NK(r && r.template)));
    for (const k of ['p', 'o', 'cp', 'co', 'kp', 'ko']) if (w[k].length > PRG2_WIN) w[k].shift();
    wins.set(x.team, w); }
  o.rep = rep;
  return JSON.parse(JSON.stringify(o));
};`;
module.exports = { CX_SRC, D46_SRC, cxRows, readLastConds, GZ_COLS, P5D46 };   // D46：単体試験（F46A）・G3 が同じ定義を読む
if (require.main === module) (async () => {
  const mode = opt('mode', 'legacy'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), opts = opt('opts', null), call = opt('call', '1') === '1', maxG = Number(opt('games', 0));
  const dictDir = opt('dict', null), e1 = opt('e1', '1') === '1';
  const bdir = opt('build', 'prg2f_build'), lastCF = opt('lastconds', path.join(__dirname, '前の球を読む条件.tsv'));   // D46
  if (call && !dictDir) throw new Error('--dict が要る（辞書/新 の dir）');
  const lastC = call ? readLastConds(lastCF) : null;
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  const t0 = hr();
  await run(H, 'newSeason', cfg);
  // 計画 §10 D30：O57zh3c から新しいゲームの初期値が strict なので、legacy の時もはっきり指定し、getCi4Mode でその名前になったことを確かめる（ちがえば止める）
  await run(H, 'setCi4Mode', { mode });
  const ci4M = await run(H, 'getCi4Mode', {});
  if (ci4M.mode !== mode) throw new Error(`STOP CI4 のモードが ${mode} にならない（getCi4Mode=${ci4M.mode}）`);
  if (opts) { const N = H._N(); N.gopt = Object.assign({}, N.gopt || {}, JSON.parse(opts)); }
  const has = call ? !!H.ev('typeof hlPrg2 === "function"') : false;
  if (call && !has) throw new Error('このエンジンに hlPrg2 が無い（--call 0 で回すこと）');
  let dictChk = null;
  if (call) {
    // 辞書を TSV から読み、エンジンに入った辞書と照らす（ID・意味・文・requires、意味の段・anchor・requires・forbids・mutex）
    const { M: dm, V: dv, drop: dDrop, rejPath } = loadDict(dictDir, bdir), sp = s => String(s || '').split(',').map(t => t.trim()).filter(Boolean);
    const means = {}, vars = {}; for (const m of dm) means[m.meaningId] = { phase: m.phase, anchor: sp(m.anchor), req: sp(m.requires), fb: sp(m.forbids), mutex: sp(m.mutex) };
    for (const v of dv) vars[v.variantId] = { meaningId: v.meaningId, text: v.text, req: sp(v.requires), fb: sp(v.forbids) };
    const eng = H.ev(`({ M: PRG2_NEW_MEANINGS.map(m => [m.meaningId, m.phase, m.anchor, m.requires, m.forbids, m.mutex]), V: PRG2_NEW_VARIANTS.map(v => [v.variantId, v.meaningId, v.text, v.requires, v.forbids || '']), T: Object.fromEntries(FINAL_RULES.flatMap(r => r[6].map(t => [t[0], t[1]]))) })`);
    const key = (xs) => xs.map(s => sp(s).join(',')).join('|');
    let vBad = 0, mBad = 0; const eV = new Map(eng.V.map(v => [v[0], v])), eM = new Map(eng.M.map(m => [m[0], m]));
    for (const v of dv) { const e = eV.get(v.variantId); if (!e || e[1] !== v.meaningId || e[2] !== v.text || key([e[3], e[4]]) !== key([v.requires, v.forbids])) vBad++; }
    for (const m of dm) { const e = eM.get(m.meaningId); if (!e || e[1] !== m.phase || key([e[2], e[3], e[4], e[5]]) !== key([m.anchor, m.requires, m.forbids, m.mutex])) mBad++; }
    // D46：エンジンにあって TSV（門に落ちた物と上書きの drop を除いた後）に無い文面・意味（逆向きの照らし。0 が決まり）
    const dvIds = new Set(dv.map(v => v.variantId)), dmIds = new Set(dm.map(m => m.meaningId)), engExtraV = eng.V.filter(v => !dvIds.has(v[0])).map(v => v[0]), engExtraM = eng.M.filter(m => !dmIds.has(m[0])).map(m => m[0]);
    dictChk = { withForbids: dv.filter(v => sp(v.forbids).length).length, tsvMeanings: dm.length, tsvVariants: dv.length, engMeanings: eng.M.length, engVariants: eng.V.length, variantBad: vBad, meaningBad: mBad, existingTemplates: Object.keys(eng.T).length,
      engExtraV: engExtraV.length, engExtraM: engExtraM.length, engExtraEx: [...engExtraV, ...engExtraM].slice(0, 10), build: bdir, rejectedTable: rejPath, drop: dDrop.length, lastConds: lastC.length, lastCondsFile: lastCF };
    H.ev(`window.__PRG1_DICT = ${JSON.stringify({ means, vars, tplText: eng.T })}; window.__PRG1_LASTC = ${JSON.stringify(lastC)}; window.__PRG1_DROP = ${JSON.stringify(dDrop)};`);
    H.ev(CHK);
  }
  if (e1) H.ev(E1);
  const gz = call ? zlib.createGzip({ level: 6 }) : null, ws = call ? fs.createWriteStream(outP + '.games.jsonl.gz') : null; if (gz) gz.pipe(ws);
  const seen = new Set(), agg = { games: 0, lost: 0, steps: 0, rows: 0, reasons: 0, noOut: 0, callMs: [], chkMs: [], a: 0, b: 0, bN: 0, c: { pitch: [0, 0], zone: [0, 0], pitcher: [0, 0] }, cEx: [], center: { slot: 0, words: 0, rows: 0, zone4Slot: 0 },
    cls: { exc: 0, excRows: 0, excReasons: 0, phase: 0, forcedRows: 0, forcedReasons: 0, tacticBad: 0, actorBad: 0 }, ex: [], A: [0, 0], Aexc: 0, rep: { n: 0, prg2: 0, orig: 0, clPrg2: 0, clOrig: 0, excluded: 0, single: 0, singleRepPrg2: 0, singleRepOrig: 0, nearKeyPrg2: 0, nearKeyOrig: 0, nearFlag: 0, hideN: 0, hideRep: 0, ex: [] }, d: { orig: {}, prg2: {}, origCond: {}, prg2Cond: {}, deep: { orig: {}, prg2: {} } }, p9: { checked: 0, sameBad: 0, tierBad: 0, ex: [] },
    nw: { n: 0, nR: 0, nM: 0, nS: 0, nO: 0, sRuleBad: 0, sMainBad: 0, reqBad: 0, ruleBad: 0, anchorBad: 0, phaseBad: 0, mReqBad: 0, fbBad: 0, vfbBad: 0, onceBad: 0, mutexBad: 0, unknown: 0, slotT: [0, 0], slotRow: [0, 0], slotBy: {}, center: 0, keptInView: 0, badV: {}, ex: [] },
    ia: { rows: 0, engOnly: {}, iaOnly: {}, engOnlyRows: 0, err: 0, ex: [] }, fired: { v: {}, m: {}, fb: {}, cond: {} }, skipSel: 0,
    p5: { shown: 0, e: [0, 0], eNoPrev: 0, eSide: [0, 0], eSideNoPrev: 0, f: [0, 0], fAtom: 0, fDirect: 0, fOnly: 0, fW: { sel: 0, pitch: 0, zone: 0 }, g2: [0, 0], gFork: [0, 0], forkPitch: 0, skip: 0, slots: 0, hide: 0, recShown: 0, hZ: [0, 0], hT: [0, 0], hS: [0, 0], hD: [0, 0], hF: [0, 0], hW: [0, 0], p1: [0, 0], p2: [0, 0], p3: [0, 0], p4: [0, 0], p5: [0, 0], pExc: [0, 0], hNoPrev: 0, lfReasons: 0, lfNew: 0, lfRec: 0, lfOld: 0, lfXseq: 0, ex: [], ...JSON.parse(JSON.stringify(P5D46)) } };
  const addArr = (dst, k, v) => { const t = dst[k] || (dst[k] = v.map(() => 0)); v.forEach((x, i) => { t[i] += x || 0; }); };
  const addMap = (dst, src) => { for (const [k, v] of Object.entries(src || {})) dst[k] = (dst[k] || 0) + v; };
  let lastAdv = null;
  for (let step = 0; step < 400; step++) {
    if (maxG && agg.games + agg.lost >= maxG) break;
    const r = await run(H, 'advanceExactGames', { n: 1 }); agg.steps++; lastAdv = r;
    if (!r.gamesAdvanced) break;
    if (!call) continue;
    const N = H._N(), rec = (N.S.ai1035 && N.S.ai1035.recent) || [], fresh = rec.filter(g => g && !seen.has(g.key));
    agg.lost += Math.max(0, r.gamesAdvanced - fresh.length);
    for (const g of fresh) {
      seen.add(g.key);
      const c0 = hr(), P = await run(H, 'getPitchReasons', { game: g.key, tier: 'standard' }), c1 = hr(); agg.callMs.push(c1 - c0);
      const G = P.games[0]; if (!G) continue;
      const k0 = hr(), C = H.ev('window.__prg1chk')(N, g.key), k1 = hr(); agg.chkMs.push(k1 - k0);
      agg.games++; agg.rows += C.rows; agg.reasons += C.reasons; agg.noOut += C.noOut; agg.a += C.a; agg.b += C.b; agg.bN += C.bN; agg.A[0] += C.A[0]; agg.A[1] += C.A[1];
      for (const k of ['pitch', 'zone', 'pitcher']) { agg.c[k][0] += C.c[k][0]; agg.c[k][1] += C.c[k][1]; }
      for (const k of Object.keys(agg.center)) agg.center[k] += C.center[k];
      for (const k of Object.keys(agg.rep)) if (k !== 'ex') agg.rep[k] += C.rep[k] || 0; for (const e of C.rep.ex) if (agg.rep.ex.length < 30) agg.rep.ex.push({ game: g.key, ...e });
      agg.cls.exc += C.cls.exc; agg.cls.excRows += C.cls.excRows; agg.cls.excReasons += C.cls.excReasons; agg.cls.phase += C.cls.phase; agg.Aexc += C.Aexc;
      for (const e of C.cEx) if (agg.cEx.length < 40) agg.cEx.push({ game: g.key, ...e });
      for (const e of C.ex) if (agg.ex.length < 40) agg.ex.push({ game: g.key, ...e });
      for (const v of ['orig', 'prg2']) { for (const [k, x] of Object.entries(C.d[v].ck)) addArr(agg.d[v], k, x); for (const [k, x] of Object.entries(C.d[v].cd)) addArr(agg.d[v + 'Cond'], k, x); for (const [k, x] of Object.entries(C.d[v].deep)) if (typeof x === 'number') agg.d.deep[v][k] = (agg.d.deep[v][k] || 0) + x; }
      for (const [k, v] of Object.entries(C.nw)) { if (typeof v === 'number') agg.nw[k] += v; }
      for (const k of ['slotT', 'slotRow']) { agg.nw[k][0] += C.nw[k][0]; agg.nw[k][1] += C.nw[k][1]; }
      addMap(agg.nw.slotBy, C.nw.slotBy); addMap(agg.nw.badV, C.nw.badV); for (const e of C.nw.ex) if (agg.nw.ex.length < 40) agg.nw.ex.push({ game: g.key, ...e });
      agg.ia.rows += C.ia.rows; agg.ia.engOnlyRows += C.ia.engOnlyRows; agg.ia.err += C.ia.err || 0; addMap(agg.ia.engOnly, C.ia.engOnly); addMap(agg.ia.iaOnly, C.ia.iaOnly); for (const e of C.ia.ex) if (agg.ia.ex.length < 20) agg.ia.ex.push({ game: g.key, ...e });
      for (const [k, v] of Object.entries(C.p5)) { if (typeof v === 'number') agg.p5[k] += v; else if (Array.isArray(v) && k !== 'ex') { agg.p5[k][0] += v[0]; agg.p5[k][1] += v[1]; } }   // D42
      addMap(agg.p5.fW, C.p5.fW); addMap(agg.p5.excBy, C.p5.excBy); addMap(agg.p5.hideBy, C.p5.hideBy); for (const e of C.p5.ex) if (agg.p5.ex.length < 40) agg.p5.ex.push({ game: g.key, ...e });
      agg.skipSel += C.skipSel; addMap(agg.fired.cond, C.fired.cond); addMap(agg.fired.v, C.fired.v); addMap(agg.fired.m, C.fired.m); addMap(agg.fired.fb, C.fired.fb);
      // 主体（計画 §10 D18：段で決める。要求 C・合意 P。forced は主体を変えず、行の tactic で出す）
      const styleOf = new Map(g.rows.filter(Boolean).map(z => [String(z.id), Array.isArray(z.style) ? z.style[0] : null]));   // PRG-2：記録の行の主の型
      const actOf = new Map(g.rows.filter(Boolean).map(z => [String(z.id), Array.isArray(z.actual) ? [z.actual[0] || null, Number.isInteger(z.actual[1]) ? z.actual[1] : null] : null]));   // D45：記録の行の実投球
      // D46：記録の行の mask・outs・inn・diff・reject と、別の実装（cxRows）の prev1・prev2・relFirst・priorSame・first（gz の添え字 14〜23）
      const nz = v => v == null ? null : v, cxA = cxRows(g.rows), xOf = new Map();
      g.rows.forEach((z, i) => { if (!z) return; const c = cxA[i]; xOf.set(String(z.id), [nz(z.mask), nz(z.outs), nz(z.inn), nz(z.diff), nz(z.reject), c.p1 ? c.p1.slice(0, 3) : null, c.p2 ? c.p2.slice(0, 3) : null, c.relFirst ? 1 : 0, c.priorSame, c.first ? 1 : 0]); });
      const rows = G.rows.map(x => { if (x.forced) { agg.cls.forcedRows++; agg.cls.forcedReasons += x.reasons.length; } if (x.tactic !== !!x.forced) agg.cls.tacticBad++;
        for (const y of x.reasons) { const want = y.phase === 'agreement' ? 'P' : 'C'; if (y.actor !== want) agg.cls.actorBad++; }
        return [x.id, x.team, x.pa, x.n, x.side, x.forced ? 1 : 0, x.exception, x.req, x.ag, x.pitcher, x.reasons.map(y => [y.meaningId, y.variantId, y.phase, y.actor, y.full, y.orig, y.ok ? 1 : 0, y.why, y.cand, y.excluded ? 1 : 0, y.audit ? y.audit.fail : null, y.audit ? y.audit.skip : null]), x.before || null, styleOf.has(String(x.id)) ? styleOf.get(String(x.id)) : null, actOf.has(String(x.id)) ? actOf.get(String(x.id)) : null, ...(xOf.get(String(x.id)) || [null, null, null, null, null, null, null, null, null, null])]; });
      // seq：記録の全部の行（理由の無い行・例外の行もふくむ）の [id, 守備の球団, 例外の行は記録の文の並び・ほかは 0]。判定の台本が直前8行の窓を作る（計画 §10 D18）
      const seq = g.rows.filter(Boolean).map(x => [x.id, x.team, x.exception ? (Array.isArray(x.reason) ? x.reason : []).map(r => r && typeof r.text === 'string' ? r.text : '') : 0]);
      gz.write(JSON.stringify({ key: G.key, y: G.y, round: G.round, day: G.day, home: G.home, away: G.away, rowsAll: G.rowsAll, n: G.n, cols: GZ_COLS, rows, seq }) + '\n');
      if (agg.games % 20 === 1) {
        const ref = JSON.stringify((await run(H, 'getPitchReasons', { game: g.key, tier: 'standard', audit: false })).games[0].rows); let same = 0;
        for (let i = 0; i < 10; i++) { H.ev('PRG2_MEMO.clear()'); const s = JSON.stringify((await run(H, 'getPitchReasons', { game: g.key, tier: 'standard', audit: false })).games[0].rows); if (s === ref) same++; }
        const sig = rs => rs.map(x => x.reasons.map(y => [y.meaningId, y.variantId, y.phase, y.full].join('|')).join('/')).join('\n'); let tb = 0; const s0 = sig(JSON.parse(ref));
        for (const tier of ['short', 'detail']) { const s = sig((await run(H, 'getPitchReasons', { game: g.key, tier, audit: false })).games[0].rows); if (s !== s0) tb++; }
        agg.p9.checked++; if (same !== 10) { agg.p9.sameBad++; agg.p9.ex.push({ game: g.key, same }); } if (tb) { agg.p9.tierBad++; agg.p9.ex.push({ game: g.key, tierDiff: tb }); }
      }
    }
  }
  if (gz) { await new Promise(res => { ws.on('finish', res); gz.end(); }); }
  const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), sum = (tab, idx) => { let x = 0; for (const r of Object.values(tab || {})) if (Array.isArray(r)) x += Number(r[idx]) || 0; return x; };
  const bt = k => sum(S.bs, B[k]), pt = k => sum(S.ps, Pp[k]); const PA = bt('PA'), BB = bt('BB'), K = bt('K'), HR = bt('HR'), R = bt('R'), OUT = pt('OUT'), ER = pt('ER'), GS = pt('GS');
  const lg = { PA, BB, K, HR, R, OUT, ER, teamGames: GS, bbPA: PA ? BB / PA : null, kPA: PA ? K / PA : null, hrPA: PA ? HR / PA : null, era: OUT ? ER * 27 / OUT : null, rG: GS ? R / GS : null };
  const t1 = hr(), q = xs => { const s = xs.slice().sort((p, q) => p - q); const at = f => s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null; return { n: s.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: s.length ? s[s.length - 1] : null, sum: s.reduce((p, q) => p + q, 0) }; };
  let dict = null; if (call) dict = (await run(H, 'getReasonDictionary', {}));
  const e1r = e1 ? H.ev('JSON.parse(JSON.stringify(globalThis.__PRG1_E1))') : null;
  const ci4End = await run(H, 'getCi4Mode', {});
  const o = { tool: 'prg2_season', toolVer: 'D46', ci4Mode: { start: ci4M.mode, startInSave: ci4M.inSave, end: ci4End.mode }, hd: path.basename(hd), mode, year, seed, team, opts: opts ? JSON.parse(opts) : null, call, fp: { save: hh(H.saveText()), rng: String(H._rngState()), saveBytes: Buffer.byteLength(H.saveText()) }, lg,
    lastDate: lastAdv && lastAdv.nextDate, agg: { ...agg, callMs: q(agg.callMs), chkMs: q(agg.chkMs) }, dict: dict ? { registered: dict.registered, meanings: dict.meanings, stats: dict.stats, memo: dict.memo } : null, dictChk, e1: e1r,
    errors: (H.errors || []).slice(0, 20), ms: Math.round(t1 - t0) };
  // D44 の追記 3（PRG-2.3・O57zh4e の試験の前。厳しくする向き）：シーズンの終わりに getCenterStats（読むだけの命令）を呼び、strict の実際の中央の球の数を残す。
  //   fp（セーブ・乱数）を作ったあとに呼ぶ。all.actual＝実際に区画 4 に来た球（指定の球・手動・失投をふくむ）、all.offToCenter＝要求が区画 4 でないのに区画 4 に来た球（中央の失投）、all.req＝要求が区画 4。
  //   試運転で分かったこと：leagueYear 2013 の季節は、ゲームの中の暦（plog の年）が 2004 のまま。{year} で空なら、年を指定せずに聞きなおす（記録のある年）。
  try { let cAll = await run(H, 'getCenterStats', { year }); if (cAll.empty) cAll = await run(H, 'getCenterStats', {});
    const cCnt = await run(H, 'getCenterStats', { year: cAll.y, by: 'count' });
    o.centerStats = { yAsked: year, y: cAll.y, years: cAll.years, all: cAll.all, empty: !!cAll.empty, byCount: (cCnt.rows || []).map(r => ({ key: r.key, n: r.n, req: r.req, actual: r.actual, offToCenter: r.offToCenter })) };
    o.fpAfterCenter = { save: hh(H.saveText()), rng: String(H._rngState()) };   // 読むだけの確かめ（fp と同じが決まり）
  } catch (e) { o.centerStats = { error: String(e && e.message || e) }; }
  fs.writeFileSync(outP + '.json', JSON.stringify(o));
  const nwBad = ['sRuleBad', 'sMainBad', 'reqBad', 'ruleBad', 'anchorBad', 'phaseBad', 'mReqBad', 'fbBad', 'vfbBad', 'onceBad', 'mutexBad', 'unknown', 'center'].reduce((s, k) => s + agg.nw[k], 0) + agg.nw.slotT[1] + agg.nw.slotRow[1];
  console.log('PRG2_SEASON', o.hd, mode, year, seed, call ? 'call' : 'nocall', `games=${agg.games} lost=${agg.lost} rows=${agg.rows} reasons=${agg.reasons} a=${agg.a} b=${agg.b}/${agg.bN} new=${agg.nw.n}(R ${agg.nw.nR}・意味 ${agg.nw.nM}・S ${agg.nw.nS}・O ${agg.nw.nO}) newBad=${nwBad} iaEngOnly=${agg.ia.engOnlyRows} firedV=${Object.keys(agg.fired.v).length} center=${JSON.stringify(agg.center)} A=${agg.A} rep8=${agg.rep.prg2}/${agg.rep.orig}/${agg.rep.n} skipSel=${agg.skipSel} p5=e${agg.p5.e}/side${agg.p5.eSide}/f${agg.p5.f}/g2${agg.p5.g2}/fork${agg.p5.gFork}/skip${agg.p5.skip} d46=${['p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p5d'].map(k => k + ':' + agg.p5[k]).join('/')} lf2=${agg.p5.lfNew2p}/${agg.p5.lfNew2}/${agg.p5.lfReasons2} pExc=${agg.p5.pExc} p9=${agg.p9.sameBad}/${agg.p9.tierBad} e1=${e1r ? [e1r.rows, e1r.noSnap, e1r.bad, e1r.err] : '-'} dictChk=${JSON.stringify(dictChk)} ms=${o.ms}`);
  process.exit(0);
})().catch(e => { fs.writeSync(2, 'ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // 追記 9：ヘッドレスの quiet が console.error を差しかえるので、止まった理由が出なかった（season9・season10 のログが空）
