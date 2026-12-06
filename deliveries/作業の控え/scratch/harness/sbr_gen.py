# 盗塁の倍率（球団・年ごと）と、広島2003の本塁打の補正（選手ごと）を、試合の結果から計算してモジュールに書く
# python3 sbr_gen.py <結果のフォルダ（sbr_measure.js の json）> <前の倍率の json か - > <出力 tm_O53_99_sbreal.js> <出力 tm_O53_99_hr03.js> [hr03 の結果のフォルダ]
#  （作業のフォルダ SBR_WORK＝結果のフォルダ・倍率の json を置くところ。ないときは今のフォルダ。元のデータ SBR_KMRAW＝build/km_new/km_raw_new.txt）
#  納品70（O56e）の表は：SBR_RUNS="r0:-,r1:sbreal_f1.json,r2:sbreal_f2.json" SBR_E=0.6 python3 sbr_gen.py r2 - <sbreal.js> <hr03.js> r12h
#   （r0＝修正30の前、r1・r2＝1回目・2回目の倍率で流した結果。r12h＝r1・r2 の2003年。hr03_prev.json＝1回目の本塁打の表）
#  盗塁：f = 実際の盗塁 ÷ 試合の盗塁（同じ年にそろえたリーグで、種ごとの平均。実際の試合数に換算）。前の倍率があれば掛け合わせる
#  本塁打：選手ごとに（実際の本塁打÷打席）÷（試合の本塁打÷打席）。打席の少ない選手はチーム全体の比に寄せる
import json, sys, glob, os, statistics as st
SRC = os.path.dirname(os.path.abspath(__file__)); HERE = os.path.abspath(os.environ.get('SBR_WORK', os.getcwd()))
R = json.load(open(os.path.join(SRC, 'sbr_real_teams.json')))
V = json.load(open(os.path.join(SRC, 'sbr_versions.json')))
d, prevF, outS, outH = sys.argv[1:5]; hdir = sys.argv[5] if len(sys.argv) > 5 else d
prev = json.load(open(prevF)) if prevF != '-' else {}
sim = {}
for f in sorted(glob.glob(d + '/*.json')):
    j = json.load(open(f)); spec = j['spec']
    if spec[0] != 'Y': continue
    y = int(spec[1:5])
    for t, o in j['team'].items():
        yr = j['sp'].get(t) or 2004
        if yr != y or not o['G']: continue
        k = f'{t}{y}'; r = R[k]; sim.setdefault(k, []).append(o['SB'] * r['G'] / o['G'])
# 2回目（SBR_R1 があるとき）：倍率 f1 で流した結果も使う。盗塁は倍率の E 乗で増える（試合で測った E）ので、
#  倍率1のときの盗塁を「1回目の結果」と「2回目の結果÷f1^E」の種の数で重みをつけた平均で見積もり、f＝（実際＋1）÷（その見積もり＋1）の 1/E 乗
E = float(os.environ.get('SBR_E', '1')); sim1 = {}
if os.environ.get('SBR_R1'):
    for f in sorted(glob.glob(os.environ['SBR_R1'] + '/Y*.json')):
        j = json.load(open(f)); y = int(j['spec'][1:5])
        for t, o in j['team'].items():
            if (j['sp'].get(t) or 2004) != y or not o['G']: continue
            k = f'{t}{y}'; sim1.setdefault(k, []).append(o['SB'] * R[k]['G'] / o['G'])
# 3回目から（SBR_RUNS があるとき）：これまでのすべての回をまとめる。SBR_RUNS="r0:-,r1:sbreal_f1.json,r2:sbreal_f2.json"（結果のフォルダ:その回の倍率）
#  倍率1のときの盗塁＝すべての種の（試合の盗塁÷その回の倍率^E）の平均。f＝（（実際＋1）÷（それ＋1））の 1/E 乗
pool = {}
if os.environ.get('SBR_RUNS'):
    for spec in os.environ['SBR_RUNS'].split(','):
        rd, ff = spec.split(':'); fr = json.load(open(os.path.join(HERE, ff))) if ff != '-' else {}
        for f in sorted(glob.glob(os.path.join(HERE, rd) + '/Y*.json')):
            j = json.load(open(f)); y = int(j['spec'][1:5])
            for t, o in j['team'].items():
                if (j['sp'].get(t) or 2004) != y or not o['G']: continue
                k = f'{t}{y}'; pool.setdefault(k, []).append(o['SB'] * R[k]['G'] / o['G'] / fr.get(k, 1.0) ** E)
F = {}
for t, ys in V.items():
    for y in ys:
        k = f'{t}{y}'; r = R[k]; s = sim.get(k)
        if pool:
            if pool.get(k): F[k] = round(max(0.3, min(6.0, ((r['SB'] + 1) / (st.mean(pool[k]) + 1)) ** (1 / E))), 3)
            continue
        if not s: continue
        f0 = prev.get(k, 1.0)
        if sim1.get(k):
            n0, n1 = len(s), len(sim1[k]); base = (sum(s) + sum(x / f0 ** E for x in sim1[k])) / (n0 + n1)
            F[k] = round(max(0.3, min(6.0, ((r['SB'] + 1) / (base + 1)) ** (1 / E))), 3)
        else:
            m = st.mean(s); F[k] = round(max(0.3, min(6.0, f0 * (r['SB'] + 1) / (m + 1))), 3)
miss = [f'{t}{y}' for t, ys in V.items() for y in ys if f'{t}{y}' not in F]
dflt = round(st.median(F.values()), 3)
json.dump(F, open(os.path.join(HERE, 'sbreal_f.json'), 'w'), indent=0, sort_keys=True)
print('teams', len(F), 'missing', miss, 'median', dflt, 'min', min(F.values()), 'max', max(F.values()))

# ---- 広島2003の本塁打（選手ごと）。SBR_KEEP_HR=1 なら前の表（hr03_m.json）をそのまま使う
KEEP_HR = os.environ.get('SBR_KEEP_HR') == '1'
raw = open(os.environ.get('SBR_KMRAW', os.path.join(SRC, '..', 'build', 'km_new', 'km_raw_new.txt')), encoding='utf-8').read().split('\n')
act = {}; cur = None
for l in raw:
    if l.startswith('@'): p = l[1:].split('|'); cur = p[0] + p[1]; continue
    if cur == 'C2003' and l.startswith('b '):
        f = l[2:].split('|'); s = f[-1].split('.') if f[-1] else []
        key = f"C2003|{f[5]}|{f[0].replace(' ', '')}"
        act[key] = dict(n=f[0], PA=int(s[1]) if s else 0, HR=int(s[4]) if s else 0)
agg = {}; nseed = 0
for f in sorted(glob.glob(hdir + '/Y2003s*.json')):
    j = json.load(open(f)); nseed += 1
    for pid, p in j['pl'].items():
        if not p.get('k') or not p['k'].startswith('C2003|'): continue
        a = agg.setdefault(p['k'], dict(PA=0, HR=0)); a['PA'] += p['PA']; a['HR'] += p['HR']
prevH = json.load(open(os.path.join(HERE, 'hr03_prev.json'))) if os.path.exists(os.path.join(HERE, 'hr03_prev.json')) else {}
# チーム全体の比：実際の打席で重みをつけた（実際の率÷試合の率）。試合で100打席以上の選手で
num = den = 0
for k, a in act.items():
    s = agg.get(k)
    if not s or s['PA'] < 100 or a['PA'] < 30: continue
    num += a['HR']; den += s['HR'] / s['PA'] * a['PA']
M = num / den if den else 1.0
H = {}
for k, a in act.items():
    if a['PA'] < 1: continue
    s = agg.get(k) or dict(PA=0, HR=0); m0 = prevH.get(k, 1.0)
    w = min(s['PA'] / max(nseed, 1), a['PA']); w = w / (w + 300)
    raw_m = (a['HR'] / a['PA']) / (s['HR'] / s['PA']) if s['PA'] >= 50 and s['HR'] > 0 else M
    m = max(0.7, min(3.0, w * raw_m + (1 - w) * M))
    H[k] = round(m0 * m, 3)
if KEEP_HR: H = json.load(open(os.path.join(HERE, 'hr03_m1.json')))
json.dump(H, open(os.path.join(HERE, 'hr03_m.json'), 'w'), ensure_ascii=False, indent=0, sort_keys=True)
print('HR03 seeds', nseed, 'team ratio M', round(M, 3), 'players', len(H))
for k in sorted(H, key=lambda k: -act[k]['PA'])[:16]:
    s = agg.get(k) or dict(PA=0, HR=0); print(' ', k, 'act', act[k]['HR'], '/', act[k]['PA'], ' sim', s['HR'], '/', s['PA'], ' m', H[k])

SB_HEAD = '''// ---------------------------------------------------------------------------------------------
// 修正30：実在の球団の盗塁数に近づける（球団・年ごとの倍率）
//  ・これまで：修正24（チームの盗塁数のバランス）のあと、どの年でも盗塁が実際より少ない球団が多かった。
//    O56d で12球団をその年にそろえて1シーズンずつ進めると（37の年・234の球団・年）、実際の0.81倍（中央0.77倍）。15%以上少ない球団・年が234のうち145。
//    初期設定の2004年は、リーグ全体で481（6シーズンの平均。実際は778）。修正24の前のエンジンでも同じくらい少なかった。
//  ・直したこと：ゲームに入っている実在の球団・年（234）ごとに、実際の盗塁数（2689web.com の各球団のページの選手の盗塁の合計）に
//    合う倍率を、試合で測って決めた（12球団をその年にそろえたリーグで1シーズンずつ、種を変えて。実際の試合数に換算）。
//    倍率を変えて3回流し、盗塁が倍率の E 乗で増える（試合で測った E）として、すべての回の結果から決めた。0.3〜6倍。
//    その倍率を、チームの「試みる割合」（sbBase）に掛ける。走者ごとの曲線・チームの走れる選手の少なさに合わせる倍率・成功の見こみ・
//    監督の作戦・点差と回の調整は、修正24のまま。試みる回数が変わるので、成功・失敗（盗塁死）の割合はそのまま。
//  ・球団の年は TEAMS の ry（名簿の年。初期設定は2004）。2年目からも同じ球団・年の倍率が続く（監督の傾向と同じあつかい）。
//  ・表にない球団・年は、その球団の2004年の倍率（その年の名簿がないときは2004年の名簿になるため）。それもなければ表のまんなかの値。12球団でない相手（国際大会など）は掛けない。
//  ・試合采配で監督が出す「盗塁」のサイン、作戦の「積極的に走る」の倍率（gOptV）は変えていない。
//  ・SB_REAL.on = false で、修正29までと同じ。
// ---------------------------------------------------------------------------------------------
'''
HR_HEAD = '''// ---------------------------------------------------------------------------------------------
// 修正31：広島2003の本塁打を実際に近づける（選手ごとの「成績を史実に寄せる補正」）
//  ・これまで：広島2003で1シーズン進めると、チームの本塁打が94〜112本（O56d、2003年にそろえたリーグで4シーズン、平均106本）。実際は153本。
//    能力は「同じ年・同じリーグの中でくらべた成績」から推定しているので、本塁打の多かった2003年のセ・リーグの中では、広島の打者の長打力が
//    ふつうに近く出る。元のデータで基準の年の選手が持っている「成績を史実に寄せる補正」（K_PADJ）も、2003年はない（全体の平均の値になる）。
//  ・直したこと：広島2003の打者に、元のデータと同じ形の補正（本塁打の倍率）をつける。倍率は、試合で測った選手ごとの本塁打÷打席を、
//    実際の本塁打÷打席に合わせた値（打席の少ない選手はチーム全体の比に寄せる。0.7〜3倍）。三振・四球・安打・盗塁の補正は今までの値のまま。
//  ・画面に出る能力（長打力など）は変えていない。新しく始めた試合（広島2003の名簿を作るとき）から効く。前のセーブの選手はそのまま。
//  ・HR03.on = false で、修正30までと同じ。
// ---------------------------------------------------------------------------------------------
'''
open(outS, 'w', encoding='utf-8').write(SB_HEAD + 'const SB_REAL = { on: true, def: %s, f: %s };\n' % (dflt, json.dumps(F, separators=(',', ':'), sort_keys=True)) +
'''// 球団の倍率（名簿の年は TEAMS の ry）
function sbRealF(T) {
  if (!SB_REAL.on || !T || !T.id || typeof TEAM === 'undefined' || !TEAM[T.id]) return 1;
  const tm = typeof TEAMS !== 'undefined' ? TEAMS.find(x => x.id === T.id) : null, y = tm ? num(tm.ry, 2004) : 2004;
  const f = SB_REAL.f[T.id + y] != null ? SB_REAL.f[T.id + y] : SB_REAL.f[T.id + 2004]; return f != null ? f : SB_REAL.def; // その年の名簿がない球団は2004年の名簿になるので2004年の倍率
}
function sbRealInfo(tid) { const tm = typeof TEAMS !== 'undefined' ? TEAMS.find(x => x.id === tid) : null, y = tm ? num(tm.ry, 2004) : 2004; return { tid, y, f: sbRealF({ id: tid }), known: SB_REAL.f[tid + y] != null }; }
''')
open(outH, 'w', encoding='utf-8').write(HR_HEAD + 'const HR03 = { on: true, m: %s };\n' % json.dumps(H, ensure_ascii=False, separators=(',', ':'), sort_keys=True) +
'''// kmApplyPadj から呼ぶ：広島2003の打者なら、今までの補正（選手ごと→年→全体の平均）の本塁打だけを掛けた配列を返す
function hr03Padj(key, y) {
  if (!HR03.on || !key || HR03.m[key] == null || typeof K_PADJ === 'undefined') return null;
  const b = K_PADJ.b[key] || K_PADJ.yb[y] || K_PADJ.ab; if (!b) return null; const v = b.slice(); v[0] = b[0] * HR03.m[key]; return v;
}
''')
print('wrote', outS, outH)
