# CI4 本体A-4：モジュール tm_O53_99_zzci4b.js・ヘッドレスの headless-live.js・README.md に D1・D4・D5・D6（計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §1）を当てる。
# D3（N5）は監査のあとで足した（計画 §5）。D2（N4）・D5b（審査 A3-T12 の L1〜L3 の文）は、A2-T12 の測りなおしと審査 A3-T12 のあとで中身を決めて計画 §5 に書き、足した。
# python3 -I fix_a4.py <src モジュール> <dst モジュール> <src headless-live.js> <dst headless-live.js> <src README.md> <dst README.md>
# 置きかえる文はそれぞれ1回だけ見つかること。コメントを除いた乱数の関数・時計の数が同じこと。書いた時刻はファイルの保存の時刻を見ること。
import sys, re
sm, dm, sl, dl, sr, dr = sys.argv[1:7]
def load(p): return open(p, encoding='utf-8').read()
def strip(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(^|[^:])//[^\n]*', r'\1', t)
class F:
    def __init__(self, p): self.s = load(p); self.o = self.s
    def rep(self, a, b):
        n = self.s.count(a); assert n == 1, (n, a[:90]); self.s = self.s.replace(a, b)
    def check(self):
        for f in ['Math.random', 'RND(', 'gauss(', 'chance(', 'sRand(', 'duelRandom', 'Date.now', 'performance.now', 'new Date']:
            assert strip(self.o).count(f) == strip(self.s).count(f), f

# ---- モジュール ----
M = F(sm)
M.rep("// 本体A-3（直しの版。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md）：",
      "// 本体A-4（直しの版。計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md）：審査 A2-T14 の軽 N3〜N6 と、本体A-3 の A3-T8（監督の指示の球の数）・A3-T9（文）の直し。\n"
      "//   D2：legacy の試合の印（ST.lastLegacy）は入れ物を強く持たない（WeakRef。無い環境では今と同じ）。\n"
      "//   D3：N の無い試合の種類（noNKind）を球団の id で分ける（INTL・EX。ほかは '?'）。\n"
      "//   D6：1球の分け方を指示の中身で決める（配球サイン・ウエスト＝cons、申告敬遠・監督の1球＝manual、どちらでもない source:'M'＝manual と manualOther）。\n"
      "// 本体A-3（直しの版。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md）：")
# D4(a)(c)：止まりの文（メニューの「プレーの設定」・乱数の注）
M.rep("このままでは試合を進められない（1日を始める前に止まる。予備に、試合の最初の1球を確定する前にも止まる）。ブラウザは設定の「プレーの設定」を開くと legacy にもどせる。",
      "このままでは試合を進められない（1日を始める前に止まる。予備に、試合の最初の1球を確定する前にも止まる。そのときは、そこまでに引いた乱数はブラウザではもどらない）。ブラウザはメニューの「プレーの設定」を開くと legacy にもどせる。")
# D4(b)：止まったときの窓の案内は1回だけ（chk.msg の中に1回。4行目は出さない）
M.rep(", `理由：${chk.msg}`, '設定の「プレーの設定」を開くと legacy にもどせる（ヘッドレスは setCi4Mode で legacy か shadow を選びなおす）。'];",
      ", `理由：${chk.msg}`];   // 本体A-4 D4(b)：もどし方の案内は理由の文（chk.msg）の中に1回だけ")
# D4(b)：選択の窓（すでに「プレーの設定」を開いている）の note から、プレーの設定を開く案内を外す
M.rep("{ note: m0.err });",
      "{ note: String(m0.err).split('。ブラウザは')[0] + '。' });   // 本体A-4 D4(b)：この窓は「プレーの設定」を開いたときに出るので、開く案内は出さない")
# D5（T9-3）：getCi4Shadow の note
M.rep("別のセーブを開くと消え、命令・1日の取り消しでもどる）",
      "別のセーブを開くと消え、命令・1日の取り消しでもどる。ただし写しのあとで別のセーブを開いて記録が消えたときは、もどさずに空のまま〔要約も 0〕）")
# D3（N5）：N の無い試合の種類。TM_CUR・ctx に種類が無いときは、1035 の試合の鍵（finalStart が [年, 種類, 日, 回, 本拠の id, 相手の id] で作る）の球団の id だけを見る
M.rep("  const before = (st, d, policy) => {",
      "  // 本体A-4 D3：N の無い試合（ctx に N が無い）の種類。TM_CUR・ctx に種類があればそれ。無いときは 1035 の試合の鍵（finalStart が\n"
      "  //   [年, 種類, 日, 回, 本拠の id, 相手の id] で作る）の球団の id だけを見る：'JPN'（japanTeam の日本代表）＝INTL、'XA'・'XB'（exMatch の2チーム）＝EX。ほかは '?'（真値は読まない）\n"
      "  const noNKindOf = st => { const k = kindOf(st); if (k !== '?') return k; try { const f = st && st.g && st.g.final, p = f && f.key != null ? String(f.key).split('/') : []; if (p.length < 2) return '?'; const h = p[p.length - 2], a = p[p.length - 1]; if (h === 'JPN' || a === 'JPN') return 'INTL'; if (h === 'XA' || h === 'XB' || a === 'XA' || a === 'XB') return 'EX'; return '?'; } catch (e) { return '?'; } };\n"
      "  const before = (st, d, policy) => {")
M.rep("if (ST.curMode === 'shadow') { const k = kindOf(st); ST.sum.noN++;", "if (ST.curMode === 'shadow') { const k = noNKindOf(st); ST.sum.noN++;")
# D2（N4）：ST.lastLegacy に入れ物ではなく WeakRef を入れる（D3 のあとに当てる。D3 の挿しこみの文の最後が before の頭）
M.rep("  const before = (st, d, policy) => {",
      "  // 本体A-4 D2：legacy の試合の印は入れ物を強く持たない（WeakRef。無い環境では今と同じに入れ物を持つ）。生きているあいだの一致は今と同じ\n"
      "  const llHas = g => { const r = ST.lastLegacy; if (!r) return false; return typeof WeakRef === 'function' && r instanceof WeakRef ? r.deref() === g : r === g; };\n"
      "  const before = (st, d, policy) => {")
M.rep("    if (g === ST.lastLegacy) return null;", "    if (llHas(g)) return null;")
M.rep("if (m.mode !== 'shadow') { ST.lastLegacy = g; return null; }", "if (m.mode !== 'shadow') { ST.lastLegacy = typeof WeakRef === 'function' ? new WeakRef(g) : g; return null; }   // 本体A-4 D2")
# D6：分け方
M.rep("cons: !!(policy && (policy.sign || policy.pitchout || policy.manualBall || policy.issued)) };",
      "cons: !!(policy && (policy.sign != null || policy.pitchout)), man: !!(policy && policy.manualBall) };   // 本体A-4 D6：配球サイン（区画 0 もふくむ）・ウエスト＝cons、監督の1球＝man")
M.rep("manual = !!(d && d.source === 'M'), cons = !manual && !!v.cons;",
      "ibbD = !!(d && d.reason === 'ibb'), cons = !ibbD && !v.man && !!v.cons, manual = ibbD || v.man || (!cons && !!(d && d.source === 'M')), mo = manual && !ibbD && !v.man;   // 本体A-4 D6：1035 は配球サイン・ウエストの球も source:'M' にするので、出どころではなく指示の中身で分ける")
M.rep("x: { manual, cons, req,", "x: { manual, mo, cons, req,")
M.rep("const freshSum = () => ({ seen: 0, n: 0, err: 0, manual: 0, cons: 0,", "const freshSum = () => ({ seen: 0, n: 0, err: 0, manual: 0, manualOther: 0, cons: 0,")
M.rep("    if (x.manual) S.manual += sg;", "    if (x.manual) { S.manual += sg; if (x.mo) S.manualOther += sg; }   // 本体A-4 D6")
M.rep("lastErr: ST.lastErr, manual: S.manual,", "lastErr: ST.lastErr, manual: S.manual, manualOther: S.manualOther,")
M.rep("byKind: cp(S.byKind), manual: S.manual, cons: S.cons,", "byKind: cp(S.byKind), manual: S.manual, manualOther: S.manualOther, cons: S.cons,")
M.check()
assert M.s.count("CI4SH_VER = Object.freeze({ model: 'ci4s-v0', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN' });") == 1   # configHash を変えない

# ---- ヘッドレス：liveExport（D1） ----
L = F(sl)
L.rep("const { vol, ...base } = L.base; /* vol（記事の候補などの、このエンジンの中だけのもの）は書き出さない。",
      "const { vol, ci4m, ...base } = L.base; /* vol（記事の候補などの、このエンジンの中だけのもの）と ci4m（CI4 の記録の印。同じエンジンの中の巻きもどしだけに使い、実時間で決まる番号を持つ。本体A-4 D1）は書き出さない。")
L.check()

# ---- README（D1・D5・D6） ----
D = F(sr)
D.rep("`exc:'MANUAL'`（申告敬遠・手動の球。一致の割合から外す）。`cons:1`（監督の指示の球＝配球サイン・ウエスト・敬遠など。1035 は指示の中で選び、shadow は全部の候補から選ぶので、**一致の割合・差の分布から外し**、`summary.cons`・`consReqN`・`consSameReq` に別に数える）。",
      "`exc:'MANUAL'`（申告敬遠・監督の1球〔監督が球種とコースを決めた球〕。一致の割合から外す。1035 が監督の上書きとした球〔`source:'M'`〕で、配球サインでもウエストでもないものもここに入り、その数を `manualOther` に出す）。`cons:1`（監督の指示の球＝配球サイン・ウエスト。1035 は指示の中で選び、shadow は全部の候補から選ぶので、**一致の割合・差の分布から外し**、`summary.cons`・`consReqN`・`consSameReq` に別に数える）。")
D.rep("`key`（1球の鍵＝1035 の判断の番号。無い球は試合・打席・球の番号など）。",
      "`key`（1球の鍵＝試合ID＋1035 の判断の番号。試合ID が無い試合〔ヘッドレスの試合采配など〕は 1035 の判断の番号だけ。判断の番号が無い球は試合・打席・球の番号など）。")
D.rep("（ブラウザの1日の取り消しも同じ）。新しいエンジンで `liveResume` したときは、前のエンジンの記録は持ちこさない（記録は空から）。",
      "（ブラウザの1日の取り消しも同じ）。ただし、写しを取ったあとで別のセーブを開いて記録が消えたときは、もどさずに空のまま（要約も 0）。`liveExport` で書き出した記録から `liveResume` したときは、同じエンジンでも新しいエンジンでも、shadow の記録は持ちこさない（記録は空から。書き出しに CI4 の記録の印を入れないため）。")
D.rep("`noNKind`（その種類ごと）",
      "`noNKind`（その種類ごと。試合の種類〔`KS` 紅白戦・`FJ`・`FR` など〕があればそれ。無い試合は球団の id で、`INTL`＝国際大会〔日本代表の試合〕、`EX`＝交流試合〔日米野球・復興試合・東西対抗など〕。見分けられない試合は `?`）")
D.rep("`byKind`（試合の種類ごとの計算した球）・`manual`・`cons`・",
      "`byKind`（試合の種類ごとの計算した球）・`manual`・`manualOther`（`manual` のうち、申告敬遠でも監督の1球でもない監督の上書きの球）・`cons`・")
# D5b（審査 A3-T12 の L1・L2・L3）：記録が消える時・作りなおし
D.rep("（`loadSave`・`newSeason`・ブラウザでセーブを開く。同じセーブを開きなおしただけでは消えない）、モードを変えたとき（`setCi4Mode`）、`reset` のとき。",
      "（`loadSave`・`newSeason`・ブラウザでセーブを読みこむ。記録は読みこんだデータの入れ物ごとに持つので、同じセーブのファイルでも読みこみなおすと消える〔ヘッドレスの `loadSave` は毎回読みこみなおす〕。ブラウザでプロ野球の画面を開きなおしただけ〔読みこみなおしていない〕では消えない）、モードを変えたとき（`setCi4Mode`）、`reset` のとき。ブラウザの 1035 の画面で「乱数をそろえて比較」を押したときも消える（比較はセーブの写しで試合を回すので、別のセーブとみなす。比較の球は記録しない）。")
D.rep("- **作りなおし**：同じセーブの中で同じ試合を作りなおしたとき",
      "- **作りなおし**：試合は 1035 の試合の鍵と試合ID で見分ける。試合ID の無い試合（試合采配の試合など）は 1035 の試合の鍵だけで見分け、同じ鍵で試合ID の無い試合がもう一度来たら作りなおしとみなす。同じセーブの中で同じ試合を作りなおしたとき")
D.check()

open(dm, 'w', encoding='utf-8').write(M.s); open(dl, 'w', encoding='utf-8').write(L.s); open(dr, 'w', encoding='utf-8').write(D.s)
print('OK', len(M.o), '->', len(M.s), '|', len(L.o), '->', len(L.s), '|', len(D.o), '->', len(D.s))
