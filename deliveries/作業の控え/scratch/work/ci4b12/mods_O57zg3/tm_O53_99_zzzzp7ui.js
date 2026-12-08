// =============================================================================================
//  BASEBALL PHYSICS P7（E1〜E4）：物理エンジン（試験版）のブラウザの画面（縦画面）
//  E1：メニューの「物理エンジン」→ legacy・shadow・physics-v1 と追加プレー（bunt・doubleoff）を選ぶ。選ぶ前に、試験版であること・版・
//      既知の差（BP7_KNOWN。報告で確かめた事実だけ）・セーブに入ることを出して確かめる。選ぶ処理はヘッドレスの setPhysicsMode と同じ関数（BP2.setMode）。
//      既定は legacy のまま（何も選ばなければ何も変わらない）
//  E2：試合の画面（球跡タブなどの「直前の結果」の下）に、物理の記録（解決の結果 PlayResolution）の打球の値：速さ・角度・方向・滞空の時間・処理した野手・送球先。
//      記録のない打席は「記録なし」と理由。単位を書く。色だけで区別しない。表示の ON・OFF は端末だけ（localStorage の dotnpb_dsgn_p7hit。セーブに入らない）
//  E3：物理の分析の画面（守備・ゴロの方向・打者・球場）：ヘッドレスの getFieldingPhysics と同じ関数（bp7Fielding）の値をそのまま表にする
//  画面は読むだけ：試合の結果・乱数・セーブ（モードを選ぶときの bpMode・bpModeVer・bpExtras をのぞく）に触れない。Math.random・ゲームの乱数を呼ばない。
//  1035 FINAL の区間・作戦ボードの題名と項目には触れない。
// =============================================================================================
const P7UI_VER = 'p7-ui-1';
// ---- E3・E4：守備の物理の集計（ヘッドレスの getFieldingPhysics はこの関数を呼ぶ。P7 の A2 で headless-api.js に書いた数え方を、そのままエンジンに移した） ----
function bp7Fielding(N, A) {
  A = A || {};
  const m = typeof bp2ModeOf === 'function' ? bp2ModeOf(N) : { mode: null }, mode = m && m.mode || null, POS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'], OF = { LF: 1, CF: 1, RF: 1 };
  const trace = !(typeof BP2_S !== 'undefined' && BP2_S && BP2_S.trace === false);
  const base = { ok: true, mode, decides: mode === 'physics-v1', source: '物理の打球の記録（getContactLog と同じ。メモリだけ・最大 20000 件。セーブに入らないので、読みこんだあとは読みこんだあとの打球だけ）' };
  if (mode !== 'physics-v1' && mode !== 'shadow') return { ...base, n: 0, byPos: null, reason: 'legacy では物理の打球の記録がない（shadow・physics-v1 を選ぶと記録する）' };
  if (!trace) return { ...base, n: 0, byPos: null, reason: '打球ごとの記録が切ってある（setPhysicsTrace で on にすると、そのあとの打球を記録する）' };
  const log = typeof BP2_S !== 'undefined' && BP2_S && Array.isArray(BP2_S.log) ? BP2_S.log : [];
  const HIT = { '1B': 1, '1B内': 1, '2B': 1, '2B規': 1, '3B': 1 }, MB = [['<0', -Infinity, 0], ['0〜0.3', 0, 0.3], ['0.3〜0.8', 0.3, 0.8], ['0.8以上', 0.8, Infinity]];
  const mk = () => ({ chances: 0, PO: 0, A: 0, E: 0, TE: 0, DP: 0, outsOnBall: 0, hitsOnBall: 0, reactN: 0, reactSum: 0, byMargin: Object.fromEntries(MB.map(q => [q[0], { n: 0, ok: 0 }])) });
  const P = Object.fromEntries(POS.map(p => [p, mk()])), dir = {}, through = { n: 0, byDir: {} };
  const BT = {}, PK = {}; // P7（E3）：打者・球場（同じ記録の打球の速さ・角度・飛距離・結果を数えるだけ）
  const day0 = A.sinceDay != null ? Number(A.sinceDay) : null, y0 = A.year != null ? Number(A.year) : null;
  let n = 0, nNo = 0, nSkip = 0;
  for (const r of log) {
    if (!r || r.kind !== 'R' || !r.play || !r.play.ok) continue;
    if (y0 != null && r.y !== y0) { nSkip++; continue; } if (day0 != null && !(r.day >= day0)) { nSkip++; continue; }
    const pl = r.play, fx = pl.fx; if (!fx || !fx.cr) { nNo++; continue; }
    n++;
    for (const k of ['PO', 'A', 'E', 'TE', 'DP']) for (const p of fx.cr[k] || []) if (P[p]) P[p][k]++;
    const pr = pl.prim;
    if (pr && P[pr] && pl.code !== 'FOUL') {
      const Q = P[pr]; Q.chances++; if (pl.outs > 0) Q.outsOnBall++; if (HIT[pl.code]) Q.hitsOnBall++;
      if (Number.isFinite(fx.rt)) { Q.reactN++; Q.reactSum += fx.rt; }
      if (Number.isFinite(fx.m)) { const b = MB.find(q => fx.m >= q[1] && fx.m < q[2]); if (b) { const c = Q.byMargin[b[0]]; c.n++; if (((fx.cr.PO || []).includes(pr) || (fx.cr.A || []).includes(pr)) && !(fx.cr.E || []).includes(pr)) c.ok++; } }
    }
    const g = r.gen || {}; if (g.type === 'GB' && pl.code !== 'FOUL' && Number.isFinite(g.ph)) {
      const d = String(Math.max(-45, Math.min(30, Math.floor(g.ph / 15) * 15))); const D = dir[d] || (dir[d] = { n: 0, byPos: {} }); D.n++; if (pr) D.byPos[pr] = (D.byPos[pr] || 0) + 1;
      if (HIT[pl.code] && pr && OF[pr]) { through.n++; through.byDir[d] = (through.byDir[d] || 0) + 1; }
    }
    if (pl.code !== 'FOUL') {
      const ph = r.phys || {}, hr = pl.code === 'HR' ? 1 : 0, hit = HIT[pl.code] || hr ? 1 : 0;
      if (r.bat) { const b = BT[r.bat] || (BT[r.bat] = { id: String(r.bat), name: String(r.batN || ''), n: 0, vN: 0, vSum: 0, thN: 0, thSum: 0, hits: 0, HR: 0 }); b.n++; if (Number.isFinite(g.vKmh)) { b.vN++; b.vSum += g.vKmh; } if (Number.isFinite(g.th)) { b.thN++; b.thSum += g.th; } b.hits += hit; b.HR += hr; }
      const pkn = r.park && r.park.name ? String(r.park.name) : '（球場の名前の記録なし）', K = PK[pkn] || (PK[pkn] = { name: pkn, n: 0, HR: 0, carryN: 0, carrySum: 0, fly: 0 });
      K.n++; K.HR += hr; if (g.type === 'FB' || g.type === 'LD') { K.fly++; if (Number.isFinite(ph.carry)) { K.carryN++; K.carrySum += ph.carry; } }
    }
  }
  const byPos = {}; for (const p of POS) { const Q = P[p]; byPos[p] = { chances: Q.chances, PO: Q.PO, A: Q.A, E: Q.E, throwE: Q.TE, DP: Q.DP, outsOnBall: Q.outsOnBall, hitsOnBall: Q.hitsOnBall, reactAvg: Q.reactN ? +(Q.reactSum / Q.reactN).toFixed(3) : null, reactWhy: Q.reactN ? null : '記録なし（この守備位置が主に処理した打球がない）', byMargin: Object.fromEntries(Object.entries(Q.byMargin).map(([k, v]) => [k, { n: v.n, ok: v.ok, rate: v.n ? +(v.ok / v.n).toFixed(4) : null }])) }; }
  const batAll = Object.values(BT).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const batters = batAll.slice(0, 40).map(b => ({ id: b.id, name: b.name, n: b.n, vAvg: b.vN ? +(b.vSum / b.vN).toFixed(1) : null, thAvg: b.thN ? +(b.thSum / b.thN).toFixed(1) : null, hits: b.hits, HR: b.HR }));
  const parks = Object.values(PK).sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)).map(k => ({ name: k.name, n: k.n, HR: k.HR, fly: k.fly, carryAvg: k.carryN ? +(k.carrySum / k.carryN).toFixed(1) : null }));
  return { ...base, n, nNoDetail: nNo, nFiltered: nSkip, logKept: log.length, byPos, groundByDir: dir, groundHitsThroughInfield: through, batters, battersTotal: batAll.length, parks,
    defs: { chances: 'その守備位置が主に処理した（最初に球にふれた）フェアの打球の数', outsOnBall: 'そのうちアウトが記録された打球', hitsOnBall: 'そのうち安打になった打球', 'PO・A・E・throwE・DP': '解決の結果の刺殺・補殺・失策・悪送球・併殺にかかわった数（守備位置ごと）', reactAvg: '主に処理したときの反応の時間の平均（反応＋打球の読みのずれ。秒）', byMargin: '捕球の余裕（秒。球に間に合った時間の差）の区分ごとの、刺殺か補殺がついて失策がない割合', groundByDir: 'ゴロの打球の方向（打ち出しの水平の角度 15°きざみ。負は三塁側）ごとの、主に処理した守備位置', groundHitsThroughInfield: '外野手が主に処理したゴロの安打（内野を抜けた安打）の数と方向',
      batters: '打者ごとのフェアの打球（打球の数の多い順に40人まで）：数・打球の速さの平均（km/h）・打ち出しの角度の平均（度）・安打（本塁打をふくむ）・本塁打', parks: '球場ごとのフェアの打球：数・本塁打・フライとライナーの数・その飛距離（最初に落ちた所までの距離）の平均（m）' } };
}
if (typeof window !== 'undefined') window.__bp7ui = { fielding: N => bp7Fielding(N || (window.__game && window.__game.state && window.__game.state.npb), {}), ver: P7UI_VER };
{
  const POSJ = { P: '投手', C: '捕手', '1B': '一塁手', '2B': '二塁手', '3B': '三塁手', SS: '遊撃手', LF: '左翼手', CF: '中堅手', RF: '右翼手' };
  const CODEJ = { '1B': '単打', '1B内': '内野安打', '2B': '二塁打', '2B規': '二塁打（エンタイトル）', '3B': '三塁打', HR: '本塁打', GO: 'ゴロでアウト', FO: 'フライでアウト', LO: 'ライナーでアウト', FC: '野手選択', ROE: '失策で出塁', FOUL: 'ファウル' };
  const TYPEJ = { GB: 'ゴロ', LD: 'ライナー', FB: 'フライ', PU: '内野フライ' };
  const MODEJ = { legacy: '従来の判定（legacy）', shadow: '比べるだけ（shadow）', 'physics-v1': '物理で決める（physics-v1）' };
  const NOBALL = { K: '三振', BB: '四球', HBP: '死球', IBB: '敬遠', SH: 'バント' }; // インプレーの打球で終わらない打席の結果（試合の記録の e.c）
  const EXJ = { bunt: 'バント', doubleoff: '飛球の帰塁' };
  const baseJ = b => ['本塁', '一塁', '二塁', '三塁', '本塁'][b] || '?';
  const modeOf = N => { try { return typeof bp2ModeOf === 'function' && N ? bp2ModeOf(N).mode : 'legacy'; } catch (e) { return 'legacy'; } };
  // ---- 表示の ON・OFF（端末だけ。セーブに入らない） ----
  let hitMem = null;
  const hitOn = () => { if (hitMem != null) return hitMem; try { const v = localStorage.getItem('dotnpb_dsgn_p7hit'); hitMem = v !== '0'; } catch (e) { hitMem = true; } return hitMem; };
  const hitSet = on => { hitMem = !!on; try { localStorage.setItem('dotnpb_dsgn_p7hit', on ? '1' : '0'); } catch (e) { } };
  // ---- E2：打席の結果と物理の記録を結びつける ----
  // 打席の結果が出た直後に、前の打席のあとに足された記録（記録の通し番号 i が前の打席より大きいもの）から、同じ年・日・打者・投手・回・表裏の、
  // ファウルでない最後の記録（その打席を終えたインプレーの打球）を探す。試合の最初の打席は、通し番号の印がないので年・日・打者・投手・回・表裏だけで探す。
  // ファウルの記録しかない打席（三振・四死球など）や、見つからない打席は「記録なし」と理由。値は記録をそのまま読むだけ（作らない）
  const REC = new WeakMap(), SEEN = new WeakMap(); // V.last（打席ごとの新しいオブジェクト）→ { rec, why }。V（試合）→ 前の打席のときの記録の通し番号
  const findRec = (V, e) => {
    if (typeof BP2_S === 'undefined' || !BP2_S) return { rec: null, why: 'この版には物理の記録がない' };
    const N = V && V.N, m = modeOf(N); if (m !== 'shadow' && m !== 'physics-v1') return { rec: null, why: 'legacy（物理の記録をしない）' };
    if (BP2_S.trace === false) return { rec: null, why: '打球ごとの記録が切ってある' };
    const L = BP2_S.log || [], S = N && N.S, half = e.bottom ? '裏' : '表', y = S ? num(S.y) : null, d = S ? num(S.done) : null, i0 = SEEN.has(V) ? SEEN.get(V) : null;
    let foul = 0;
    for (let i = L.length - 1, k = 0; i >= 0 && k < 400; i--, k++) { const r = L[i]; if (!r) continue; if (i0 != null && !(r.i > i0)) break; if (y != null && r.y !== y) break; if (d != null && r.day !== d) continue;
      if (r.bat === String(e.bid) && r.pit === String(e.pid) && num(r.inn) === num(e.inn) && r.half === half) { if (r.play && r.play.code === 'FOUL') { foul++; continue; } return { rec: r, why: '' }; } }
    // 理由は、その打席の結果（試合の記録の e.c・e.code）から1つだけ書く（候補を並べない）
    const what = e.code ? String(e.code) : (NOBALL[e.c] || '打席'), fl = foul ? `（記録はファウル ${foul} 球だけ）` : '';
    if (NOBALL[e.c] && e.c !== 'SH') return { rec: null, why: `${what}：インプレーの打球で終わらなかった打席${fl}` };
    if (e.c === 'SH') return { rec: null, why: `${what}：インプレーの打球の記録がない（バントは、追加プレーのバントを選んだときだけ物理で扱う）${fl}` };
    return { rec: null, why: `${what}：インプレーの打球の記録が見つからない（物理で扱わない打球）${fl}` };
  };
  if (typeof lvResult === 'function') { const _lvRp7 = lvResult; lvResult = function (V, e) { const out = _lvRp7.apply(this, arguments); try { if (V && V.last && e) { REC.set(V.last, findRec(V, e)); if (typeof BP2_S !== 'undefined' && BP2_S) SEEN.set(V, BP2_S.n - 1); } } catch (er) { } return out; }; }
  const dirT = ph => !Number.isFinite(ph) ? '記録なし' : Math.abs(ph) < 0.5 ? 'センター方向 0°' : `${ph > 0 ? '一塁側' : '三塁側'} ${Math.abs(ph).toFixed(1)}°`;
  // 試合の画面のパネル：描いた高さぶん y を進めて返す（lv4LastResult と同じ約束）
  function p7HitPanel(c, V, y, cw) {
    const N = V && V.N, m = modeOf(N); if (m !== 'shadow' && m !== 'physics-v1') return y; // legacy では何も描かない（前と同じ画面）
    if (!V.last || V.sw) return y;
    const f = typeof lv4F === 'function' ? lv4F(V) : 1, ink = typeof LV4 !== 'undefined' ? LV4.ink : '#ffffff', t2 = typeof LV4 !== 'undefined' ? LV4.t2 : NU.t2, t3 = typeof LV4 !== 'undefined' ? LV4.t3 : NU.t3;
    const on = hitOn(), tog = () => { tt.sfx('cursor'); hitSet(!hitOn()); if (typeof lv5HotNow === 'function') lv5HotNow(); };
    const head = m === 'physics-v1' ? '打球の物理（試験版 physics-v1）' : '打球の物理（比べるだけ shadow）';
    if (!on) { const h = 34; uRR(c, 6, y, cw, h, 12, 'rgba(255,255,255,0.04)'); tx(c, fit(c, head + '　表示しない', cw - 80, 11), 14, y + 10, { size: 11, color: t3 });
      kmPill(c, 6 + cw - 8, y + 7, '表示 OFF', '#8fa0bc', { right: 1, h: 20, size: 10 }); ptHit(6, y - 5, cw, h + 10, tog, { always: true }); return y + h + 6; }
    const x0 = REC.get(V.last), rec = x0 && x0.rec, rows = [];
    if (rec) {
      const g = rec.gen || {}, ph = rec.phys || {}, pl = rec.play || {}, fx = pl.fx || null;
      const thr = fx && Array.isArray(fx.th) ? (fx.th.length ? fx.th.map(t => `${POSJ[t[0]] || t[0]}→${baseJ(t[1])}`).join('、') : 'なし') : '記録なし（この版より前の記録）';
      rows.push(['打球の速さ', Number.isFinite(g.vKmh) ? `${g.vKmh.toFixed(1)} km/h` : '記録なし'], ['打ち出しの角度', Number.isFinite(g.th) ? `${g.th.toFixed(1)}°（${TYPEJ[g.type] || g.type || '?'}）` : '記録なし'],
        ['方向（0°＝センター）', dirT(g.ph)], ['滞空の時間', Number.isFinite(ph.hang) ? `${ph.hang.toFixed(2)} 秒` : '記録なし'],
        ['処理した野手', pl.prim ? (POSJ[pl.prim] || pl.prim) : 'なし（野手がふれない打球）'], ['送球先', thr]);
      // shadow：試合の結果に使った従来の判定（記録の play.legacy）と、物理の判定を並べて比べる。同じかどうかは判定のコードがそのまま同じかで書く
      const cj = v => v ? `${CODEJ[v] || v}（${v}）` : '記録なし';
      if (m === 'shadow') rows.push(['試合の結果（従来の判定）', cj(pl.legacy), 1]);
      rows.push([m === 'physics-v1' ? '物理の判定（試合の結果）' : `物理の判定（比べるだけ）${pl.legacy && pl.code ? (pl.legacy === pl.code ? '：従来と同じ' : '：従来とちがう') : ''}`, cj(pl.code), 1]);
    }
    const lh = Math.round(13 * f), cellH = Math.round(lh + 22), half = (cw - 28) / 2;
    for (const r of rows) if (!r[2] && fit(c, r[1], half, lh, true) !== String(r[1])) r[2] = 2; // 半分の幅に入りきらない値（「なし（野手がふれない打球）」・送球が2つ以上など）は、切らずに全幅の行で描く
    // 全幅の行と、記録なしの理由は、切らずに折り返す（uWrap：ゲームの折り返し。行数ぶん高さを足す）
    const WR = r => r[2] ? { a: uWrap(c, r[0], cw - 20, 10), b: uWrap(c, String(r[1]), cw - 20, lh, true) } : null, rowH = w => w.a.length * 14 + w.b.length * (lh + 6) + 8;
    for (const r of rows) r.w = WR(r);
    const why = x0 ? x0.why : 'この打席の物理の記録を読んでいない（試合の画面を開く前の打席）', whyL = rec ? [] : uWrap(c, why, cw - 20, 10);
    // 「結果」の行（試合の画面の lvBB が結果のコードから作る表示用の打球の値）と、この欄（物理の記録）は別のもの。食いちがうことがあるので書いておく
    const noteL = rec ? uWrap(c, '※上の「結果」の行の打球の種類・方向・速さ・飛距離は、試合の画面が結果から作る表示用の値で、物理の記録ではない。この欄が物理の記録。', cw - 20, 10) : [];
    let h = 12 + 18 + 4; if (rec) { let col = 0; for (const r of rows) { if (r[2]) { if (col) { h += cellH; col = 0; } h += rowH(r.w); } else { col++; if (col === 2) { h += cellH; col = 0; } } } if (col) h += cellH; h += noteL.length * 14 + 6; } else h += 20 + whyL.length * 14 + 6;
    uRR(c, 6, y, cw, h, 12, 'rgba(255,255,255,0.05)');
    tx(c, fit(c, head, cw - 100, 12, true), 14, y + 10, { size: 12, bold: true, color: t2 }); kmPill(c, 6 + cw - 8, y + 8, '表示 ON', NU.acc, { right: 1, h: 20, size: 10 }); ptHit(6 + cw - 96, y - 4, 96, 44, tog, { always: true });
    let yy = y + 34;
    if (!rec) { tx(c, '記録なし', 14, yy, { size: Math.round(13 * f), bold: true, color: ink }); whyL.forEach((t, i) => tx(c, t, 14, yy + 20 + i * 14, { size: 10, color: t3 })); return y + h + 6; }
    let col = 0;
    for (const r of rows) {
      if (r[2]) { if (col) { yy += cellH; col = 0; } const w = r.w; fr(c, 14, yy - 2, cw - 16, 1, 'rgba(255,255,255,0.08)'); w.a.forEach((t, i) => tx(c, t, 14, yy + 2 + i * 14, { size: 10, color: t3 })); w.b.forEach((t, i) => tx(c, t, 14, yy + 2 + w.a.length * 14 + i * (lh + 6), { size: lh, bold: true, color: ink })); yy += rowH(w); continue; }
      const cx = 14 + col * (half + 8); tx(c, fit(c, r[0], half, 10), cx, yy, { size: 10, color: t3 }); tx(c, fit(c, r[1], half, lh, true), cx, yy + 14, { size: lh, bold: true, color: ink });
      col++; if (col === 2) { yy += cellH; col = 0; }
    }
    if (col) yy += cellH;
    noteL.forEach((t, i) => tx(c, t, 14, yy + 2 + i * 14, { size: 10, color: t3 }));
    return y + h + 6;
  }
  // 球跡タブ（と試合の終わりの「直前の結果」）だけ：maxPitch が 0 の呼び出し。対戦タブの短い「直前の結果と最後の3球」（maxPitch 3）には足さない（対戦タブの配置を変えない）
  if (typeof lv4LastResult === 'function') { const _lrP7 = lv4LastResult; lv4LastResult = function (c, V, L, y, cw, maxPitch) { const y2 = _lrP7.apply(this, arguments); if (num(maxPitch) !== 0) return y2; try { return p7HitPanel(c, V, y2, cw); } catch (er) { return y2; } }; }
  // ---- E3：物理の分析の画面 ----
  let cache = null; // 同じ記録の数・モードなら作りなおさない（毎フレーム数えない）
  const fieldingOf = N => { const key = [modeOf(N), typeof BP2_S !== 'undefined' && BP2_S ? BP2_S.n : -1, typeof BP2_S !== 'undefined' && BP2_S && BP2_S.log ? BP2_S.log.length : -1, typeof BP2_S !== 'undefined' && BP2_S ? BP2_S.trace : null].join('|'); if (!cache || cache.key !== key) cache = { key, v: bp7Fielding(N, {}) }; return cache.v; };
  const TABS7 = ['守備', 'ゴロの方向', '打者', '球場'];
  // ゴロの方向の区間の名前：パネルの方向（「一塁側 22.3°」）と同じく、側の名前と 0〜45° で書く（d は区間の下の端。負は三塁側）
  const dirL = d => d < 0 ? `三塁側 ${-(d + 15)}〜${-d}°` : `一塁側 ${d}〜${d + 15}°`;
  // ゴロの方向の扇形（本塁から見た 6 区間。色の濃さと数で打球の数。数は記録をそのまま書く。表と同じ値）
  function fan(c, x, y, w, F) {
    const R = Math.round(Math.min(w * 0.38, 118)), top = 30, H = top + R + 30, cx = Math.round(x + w / 2), cy = Math.round(y + top + R), D = [-45, -30, -15, 0, 15, 30];
    const ns = D.map(d => num(F.groundByDir[String(d)] && F.groundByDir[String(d)].n)), mx = Math.max(1, ...ns), rad = a => a * Math.PI / 180;
    kmGlass(c, x, y, w, H, { r: 14 });
    D.forEach((d, i) => {
      const a0 = rad(-90 + d), a1 = rad(-75 + d), am = (a0 + a1) / 2;
      c.save(); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a1); c.closePath(); c.fillStyle = hexA(NU.acc, 0.10 + 0.62 * ns[i] / mx); c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,0.22)'; c.stroke(); c.restore();
      tx(c, String(ns[i]), Math.round(cx + Math.cos(am) * (R + 13)), Math.round(cy + Math.sin(am) * (R + 13)) - 7, { size: 12, bold: true, color: '#ffffff', align: 'center' });
    });
    fr(c, cx - 4, cy - 4, 8, 8, '#ffffff');
    tx(c, '三塁側', x + 12, cy - 16, { size: 11, bold: true, color: NU.t2 }); tx(c, '一塁側', x + w - 12, cy - 16, { size: 11, bold: true, color: NU.t2, align: 'right' });
    tx(c, fit(c, 'ゴロの打球の数（濃いほど多い・■は本塁）', w - 48, 10), cx, cy + 10, { size: 10, color: NU.t3, align: 'center' });
    return H;
  }
  function p7AnaDraw(c, sc, N, x, y, w, done, st) {
    const F = fieldingOf(N); let yy = y;
    const since = typeof BP2_S !== 'undefined' && BP2_S && BP2_S.since ? `${BP2_S.since.y}年の${BP2_S.since.day}日目のあとから` : '起動・読みこみのあとから';
    // 標本の行は切らずに折り返す。表に入る打球（フェア）と入らない打球（ファウル）の数も書く（フェアの数＝球場の表の合計。どの表も同じ記録を数える）
    const fair = F.byPos ? F.parks.reduce((s, p) => s + num(p.n), 0) : 0;
    const smp = uWrap(c, F.byPos ? `記録した打球 ${F.n} 球（${since}）。表に入るのはフェアの打球 ${fair} 球で、ファウル ${F.n - fair} 球は入らない。記録はメモリだけで、セーブに入らない。` : F.reason, w - 24, 11);
    const gh = 34 + smp.length * 16 + 8;
    kmGlass(c, x, yy, w, gh, { r: 14 }); tx(c, fit(c, `モード：${MODEJ[F.mode] || F.mode}`, w - 24, 13, true), x + 12, yy + 10, { size: 13, bold: true, color: '#ffffff' });
    smp.forEach((t, i) => tx(c, t, x + 12, yy + 34 + i * 16, { size: 11, color: NU.t2 })); yy += gh + 10;
    if (!F.byPos) { tx(c, '記録なし', x + 4, yy, { size: 14, bold: true, color: '#ffffff' }); return yy + 30 - y; }
    const k = Math.max(0, Math.min(TABS7.length - 1, num(st.tab))); yy += ptSeg(c, x, yy, w, TABS7, k, i => { st.tab = i; }, { h: 48, fs: 12, pad: 8, equal: true }) + 10;
    if (k === 0) {
      yy += ptSec(c, x, yy, w, '守備位置ごと', '主に処理した打球') + 4;
      const rows = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'].map(p => { const q = F.byPos[p]; return { c: [POSJ[p], q.chances, q.PO, q.A, q.E, q.reactAvg == null ? '記録なし' : q.reactAvg.toFixed(2)] }; });
      const sumCh = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'].reduce((s, p) => s + num(F.byPos[p].chances), 0);
      yy += ptTable(c, x, yy, w, [{ t: '守備' }, { t: '打球処理', w: 58 }, { t: '刺殺', w: 38 }, { t: '補殺', w: 38 }, { t: '失策', w: 38 }, { t: '反応(秒)', w: 58 }], rows, { rh: 30 }) + 8;
      yy += note(c, x, yy, w, ['打球処理＝その守備位置が主に処理した（最初に球にふれた）フェアの打球の数。守備機会（刺殺＋補殺＋失策）とはちがう。刺殺には、ほかの野手の送球を捕ったアウトもふくむ（一塁手・捕手の刺殺が打球処理より多いのはこのため）。補殺・失策も解決の結果の数。反応＝主に処理したときの反応の時間の平均（秒）。',
        `打球処理の合計 ${sumCh} 球。フェアの打球 ${fair} 球との差 ${fair - sumCh} 球は、野手がふれない打球（本塁打など）。`]);
    } else if (k === 1) {
      yy += ptSec(c, x, yy, w, 'ゴロの方向（15°きざみ）', '0°＝センター') + 4;
      const ks = Object.keys(F.groundByDir).map(Number).sort((a, b) => a - b);
      if (ks.length) yy += fan(c, x, yy, w, F) + 10;
      const rows = ks.map(d => { const D = F.groundByDir[String(d)], top = Object.entries(D.byPos).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([p, v]) => `${POSJ[p] || p} ${v}`).join('・'); return { c: [dirL(d), D.n, top, num(F.groundHitsThroughInfield.byDir[String(d)])] }; });
      if (rows.length) yy += ptTable(c, x, yy, w, [{ t: '方向' }, { t: '打球', w: 40, al: 'center' }, { t: '主に処理（多い順）', w: Math.max(104, w - 210), al: 'left' }, { t: '抜けた', w: 46 }], rows, { rh: 30 }) + 8; else { tx(c, '記録なし（ゴロの打球がない）', x + 4, yy, { size: 12, color: NU.t2 }); yy += 24; }
      yy += note(c, x, yy, w, [`方向は本塁から見た角度（0°＝センター）。三塁側 30〜45° は 30° より三塁線寄り、一塁側 30〜45° は 30° より一塁線寄り（45° をこえるものもふくむ）。抜けた＝外野手が主に処理したゴロの安打（内野を抜けた安打）。合計 ${F.groundHitsThroughInfield.n} 本。`]);
    } else if (k === 2) {
      yy += ptSec(c, x, yy, w, '打者ごと', `打球の多い順（${F.batters.length}／${F.battersTotal}人）`) + 4;
      const rows = F.batters.map(b => ({ c: [b.name || b.id, b.n, b.vAvg == null ? '記録なし' : b.vAvg.toFixed(1), b.thAvg == null ? '記録なし' : b.thAvg.toFixed(1), b.hits, b.HR] }));
      if (rows.length) yy += ptTable(c, x, yy, w, [{ t: '打者' }, { t: '打球', w: 38 }, { t: '速さ', w: 46 }, { t: '角度', w: 40 }, { t: '安打', w: 36 }, { t: '本', w: 28 }], rows, { rh: 30 }) + 8; else { tx(c, '記録なし', x + 4, yy, { size: 12, color: NU.t2 }); yy += 24; }
      yy += note(c, x, yy, w, ['速さ＝打球の速さの平均（km/h）。角度＝打ち出しの角度の平均（度）。安打は本塁打をふくむ。本＝本塁打。フェアの打球だけ。']);
    } else {
      yy += ptSec(c, x, yy, w, '球場ごと', `${F.parks.length}球場`) + 4;
      const rows = F.parks.map(p => ({ c: [p.name, p.n, p.HR, p.fly, p.carryAvg == null ? '記録なし' : p.carryAvg.toFixed(1)] }));
      if (rows.length) yy += ptTable(c, x, yy, w, [{ t: '球場' }, { t: '打球', w: 42 }, { t: '本', w: 30 }, { t: '飛球', w: 40 }, { t: '飛距離', w: 56 }], rows, { rh: 30 }) + 8; else { tx(c, '記録なし', x + 4, yy, { size: 12, color: NU.t2 }); yy += 24; }
      yy += note(c, x, yy, w, ['本＝本塁打。飛球＝フライとライナー。飛距離＝フライとライナーの最初に落ちた所までの距離の平均（m）。']);
    }
    return yy - y;
  }
  function note(c, x, y, w, lines) { let yy = y; for (const s of lines) for (const l of uWrap(c, s, w - 8, 11, false)) { tx(c, l, x + 4, yy, { size: 11, color: NU.t3 }); yy += 16; } return yy - y + 6; }
  async function p7AnalysisPage(sc, N) { await kmPage(sc, '物理の分析', { sub: '試験版・メモリだけの記録', key: 'p7ana', draw: p7AnaDraw }); }
  // ---- E1：物理エンジン（試験版）の設定 ----
  const knownLines = () => { const K = typeof BP7_KNOWN !== 'undefined' ? BP7_KNOWN : []; const out = []; for (const k of K) { out.push(`・${k.h}`); out.push(`　${k.t}`); out.push(`　（出典：${k.src}）`); } return out.length ? out : ['（この版には既知の差の一覧がない）']; };
  const wrapL = L => L.flatMap(s => typeof pnWrap === 'function' ? pnWrap(s) : [s]);
  const verOf = m => m === 'physics-v1' ? (typeof BP4_VER !== 'undefined' ? BP4_VER.model : '?') : (typeof BP2_VER !== 'undefined' ? BP2_VER.model : '?');
  async function p7Confirm(sc, N, mode) {
    // 先頭に、この窓のあとの手順（まだ変わっていないこと・次の画面で「する／やめる」を選ぶこと）を書く。「とじる」はゲームの窓の決まったボタン
    const L = ['【まだ変わっていません】', 'この窓をとじると、次の画面で選びます：', `「${mode} にする」か「やめる」`, '', `これは試験版です。版：${verOf(mode)}`, '選んだモードはセーブに入り、このあとの試合（自分の試合も、ほかの試合も）に使われます。既定は legacy（従来の判定）です。いつでも legacy にもどせます。'];
    if (mode === 'physics-v1') L.push('インプレーの打球の結果（安打・アウト・進塁）を、物理（打球・野手・送球・走者）で決めます。試合の結果・乱数・成績は、従来の判定と変わります。');
    if (mode === 'shadow') L.push('試合の結果は従来の判定のままです。インプレーの打球ごとに、物理ならどうなったかを記録して比べます（記録はメモリだけで、セーブに入りません）。');
    if (mode !== 'legacy') { L.push('', '既知の差（報告で確かめた事実）：'); L.push(...knownLines()); }
    L.push('', 'この窓をとじると、次の画面で選びます：', `「${mode} にする」か「やめる」`);
    await sc.info(`${mode} を選ぶ前に`, wrapL(L));
    const k = await sc.pick(`${mode} にしますか`, [{ label: `${mode} にする（セーブに入る）`, sub: mode === 'legacy' ? '物理を使わない。いつでも選びなおせる' : '試験版。いつでも legacy にもどせる' }, { label: 'やめる', sub: `いまの ${modeOf(N)} のまま` }], { note: `いま：${modeOf(N)}`, idx: 1 });
    return k === 0;
  }
  function p7Set(sc, N, mode, extras) {
    const r = BP2.setMode(N, mode, extras);
    if (!r.ok) { sc.say(`変えられなかった：${String(r.err).slice(0, 80)}`, typeof UC !== 'undefined' ? UC.bad : undefined); return r; }
    sc.say(`物理エンジン：${r.mode}（${r.model}）${r.extras && r.extras.length ? '　追加プレー ' + r.extras.map(v => EXJ[v] || v).join('・') : ''}`); return r;
  }
  async function p7PhysMenu(sc, N) {
    if (!N || typeof BP2 === 'undefined' || !BP2.setMode) { await sc.info('物理エンジン（試験版）', ['この版には物理エンジンがありません。']); return; }
    for (;;) {
      const m = modeOf(N), ex = Array.isArray(N.bpExtras) ? N.bpExtras : [], ck = v => v === m ? '✓' : '';
      const items = [
        // 説明の行は、320 幅でも語の途中で折れないように、意味の切れ目で改行する（wrap は \n で行を分ける）
        { label: MODEJ.legacy, right: ck('legacy'), sub: '既定。物理を使わない（いままでと同じ）' },
        { label: MODEJ.shadow, right: ck('shadow'), sub: '試合の結果は従来のまま。\n物理ならどうなるかを記録して比べる' },
        { label: MODEJ['physics-v1'], right: ck('physics-v1'), sub: `インプレーの打球を物理で決める\n（試験版 ${verOf('physics-v1')}）` },
        { label: '追加プレー（physics-v1 のとき）', right: m === 'physics-v1' ? (ex.length ? ex.join('・') : 'なし') : '—', sub: 'バント・飛球の帰塁（doubleoff）。\n係数は校正していない（既知の差）' },
        { label: '既知の差（試験版の制約）', sub: '報告で確かめた差の一覧' },
        { label: '物理の分析（守備・打者・球場）', sub: '記録した打球の表（メモリだけ）' },
        { label: '試合の画面の打球の値', right: hitOn() ? 'ON' : 'OFF', sub: '球跡タブに出す（shadow・physics-v1）\nこの端末だけの設定' },
        { label: 'もどる' }];
      const st = (() => { try { return bp2ModeOf(N); } catch (e) { return { ok: true }; } })();
      // 選択の塗り（カーソル）を、✓ と同じ「いまのモード」の行に置く（前は先頭の legacy の行に残っていた）
      const k = await sc.pick('物理エンジン（試験版）', items, { idx: Math.max(0, ['legacy', 'shadow', 'physics-v1'].indexOf(m)), note: `いま：${m}${N.bpModeVer ? '（' + N.bpModeVer + '）' : ''}${st && st.ok === false ? '　注意：' + String(st.err).slice(0, 60) : ''}` });
      if (k < 0 || k === 7) return;
      if (k <= 2) { const mode = ['legacy', 'shadow', 'physics-v1'][k]; if (mode === m && (st.ok !== false)) { sc.say(`いまも ${mode}`); continue; } if (await p7Confirm(sc, N, mode)) p7Set(sc, N, mode, undefined); continue; }
      if (k === 3) { if (m !== 'physics-v1') { sc.say('追加プレーは physics-v1 のときだけ選べる'); continue; }
        const OPT = [[[], 'なし'], [['bunt'], 'バント（bunt）'], [['doubleoff'], '飛球の帰塁（doubleoff）'], [['bunt', 'doubleoff'], 'バントと飛球の帰塁（両方）']], cur = ex.slice().sort().join(','), ci = OPT.findIndex(([a]) => a.slice().sort().join(',') === cur);
        const j = await sc.pick('追加プレー（physics-v1）', OPT.map(([a, l]) => ({ label: l, right: a.slice().sort().join(',') === cur ? '✓' : '' })), { note: '追加プレーの係数は校正していない（既知の差）。セーブに入る', idx: Math.max(0, ci) });
        if (j >= 0) p7Set(sc, N, 'physics-v1', OPT[j][0]); continue; }
      if (k === 4) { await sc.info('既知の差（試験版の制約）', wrapL([`版：${verOf('physics-v1')}`, ...knownLines()])); continue; }
      if (k === 5) { await p7AnalysisPage(sc, N); continue; }
      if (k === 6) { hitSet(!hitOn()); sc.say(`試合の画面の打球の値：${hitOn() ? 'ON' : 'OFF'}`); continue; }
    }
  }
  if (typeof window !== 'undefined' && window.__bp7ui) Object.assign(window.__bp7ui, { menu: (sc, N) => p7PhysMenu(sc, N), analysis: (sc, N) => p7AnalysisPage(sc, N), hitOn, hitSet, recOf: V => (V && V.last ? REC.get(V.last) || null : null) });
  // メニュー（縦画面）のタイルに「物理エンジン」を足す（遊び方の前）。ほかのタイルの順・動きは同じ
  if (typeof soloMenuDraw === 'function') {
    soloMenuDraw = function (c, sc, N, x, y, w, done) {
      const g = sc.g, C = npbCfg(N), ori = { auto: '自動', tate: '縦', yoko: '横' }[C.ori || 'auto']; let yy = y;
      const who = N.mgr ? `${N.mgr.name}監督・${TEAM[N.mgr.team].short}` : `${g.state.profile.familyName} ${g.state.profile.givenName}（${ageOf(g)}歳）`;
      kmGlass(c, x, yy, w, 70, { r: 18 }); tx(c, who, x + 16, yy + 14, { size: 15, bold: true, color: '#ffffff' }); tx(c, `${g.lastSave ? `前回のセーブ ${g.lastSave}` : 'まだセーブしていない'}${N.mgr ? '' : `　所持金 ${yen(g.state.money)}`}`, x + 16, yy + 40, { size: 11, color: NU.t2 }); yy += 82;
      const T = [['save', 'セーブする', '💾', g.lastSave ? '' : 'まだ'], ...(kmOn(N) ? [] : [['ev', 'イベント設定', '🎬', soloEvc(N).all ? 'ON' : 'OFF']]), ['opt', 'プレーの設定', '⚙', typeof gOptSummary === 'function' ? gOptSummary(N) : ''], ['ori', '画面の向き', '📱', ori], ['sfx', '効果音', '🔊', g.sfxOn ? 'ON' : 'OFF'], ['fs', '全画面表示', '⛶', soloIsFS() ? 'ON' : 'OFF'], ['font', '文字の大きさ', 'Aa', (SOLO_FS.find(q => q[0] === NPB_FS) || [0, '大きめ'])[1]],
        ['bp7', '物理エンジン', '⚾', modeOf(N)], ['help', '遊び方', '📖', '']];
      const cw = (w - 10) / 2;
      T.forEach(([id, l, ic, r], i) => { const bx = x + (i % 2) * (cw + 10), by = yy + Math.floor(i / 2) * 84; kmGlass(c, bx, by, cw, 76, { r: 16 }); tx(c, ic, bx + 14, by + 12, { size: 20 }); tx(c, fit(c, l, cw - 24, 14, true), bx + 14, by + 44, { size: 14, bold: true, color: '#ffffff' }); if (r) kmPill(c, bx + cw - 10, by + 12, r, r === 'OFF' || r === 'legacy' ? '#8fa0bc' : NU.acc, { right: 1, h: 20, size: 10 }); ptHit(bx, by, cw, 76, () => { tt.sfx('ok'); done({ t: id }); }); });
      yy += Math.ceil(T.length / 2) * 84 + 4;
      kmBigBtn(c, x, yy, w, 46, 'セーブしてタイトルにもどる', () => { tt.sfx('ok'); done({ t: 'quit' }); }, { ghost: 1 }); yy += 56;
      return yy - y;
    };
  }
  // メニューの答えが「物理エンジン」のとき、設定を開く（メニューの処理〈soloMenu〉は知らない答えを何もせずに流すので、ここで受ける）
  if (typeof kmPage === 'function') { const _kmPageP7 = kmPage; kmPage = async function (sc, title, o) { const r = await _kmPageP7.apply(this, arguments); try { if (o && o.key === 'menu' && r && r.t === 'bp7') await p7PhysMenu(sc, sc.N); } catch (e) { console.error('[p7ui] menu', e); } return r; }; }
}
