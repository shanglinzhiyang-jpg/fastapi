# CI4 PRG2 PRG-2.5（計画 §10 D46 の equiv）：対照のヘッドレス headless172h0 を作る（試験のためだけ。納品しない）。試験の前に書いた。書いた時刻は commit を見ること。
#  prg2_ctrl_f0.py（D45 の対照）を元に書いた（prg2_ctrl_f0.py は変えない）。
#  対照＝O57zh4h と同じコード（prg2-2.5）・同じ辞書の版の文字（prg2-d2.7）・同じ門（版9・prg2_build5.py）で、
#   (1) 辞書の 新6 の「足した文面」（文面_*.tsv＝代わりの文面）を入れない。新6 の上書きの表（上書き_*.tsv の drop・requires・forbids）は、対照の辞書にある文面の行だけ当てる
#       （外す・禁じる・requires を足すは O57zh4h と同じにして、対照の文面の集まりを O57zh4h の部分集合にする。部分集合でなければ止める）。
#       新6 は上書きの表だけの dir になる（prg2_build5.py が読める）。
#   (2) 表示の層の除外のうち D46 で足した物を外す：
#       - PRG2_TPL_FB の D46 の項目（XPITCH-10 の relFirst、XBAT-09 の firstPitch、SIDE-02 の outer2、REACT-02・SPEED-04 の slowPrev、SPEED-02 の slowPrev・slowTgt、TAN-14 の priorDiff、ABE-08 の atoms behind）
#       - lastDep を D45 の形（規則の条件に last がある時、表示の前の球が指定の球なら新しい文面を全部候補にしない）にもどす（D46 の (C) と追記 1 の prevClaim を外す）
#       行の事実を作るコード（prg2Cx・relFirst の原子）は残す（上の除外が無ければ表示に効かない。relFirst を requires に持つ新しい文面は両方に同じ形である）。
#       D46 の追記 5：lastForced2 の除外の行（前の前の球・打席の流れ）も外す
#       D46 の追記 3・4：lastDep の除外の行（lastOnly をふくむ形）を D45 の形に、PRG2_TPL_FB の追記 4 の項目（notPF・notPF2・notPFany・miss2）と PRG2_SKIP_TPL の追記 4 の 11 文面も外す
#       D46 の追記 6：断りの文（PRG2_HIDE_TEXT）・条件で選ぶ守り（oldForced）・PRG2_SKIP_TPL の追記 6 の 7 文面も外す（記録の文にもどる D45 の形）
#       D46 の追記 7（試験の前）：モジュールの行に原因の印（skc・hc）が入ったので、hide・slots・既存の文面の輪・lastDep の除外の行の型を合わせた（外す物は追記 6 と同じ）。
#         skc と sk の宣言の行（let skipped = 0, sk = null; …）は対照にも残る（断りの文が無いので表示に効かない）。prg2AlogOut も残る（hidden の行が無いので同じ物を返す）
#   (3) 取りちがえの確かめのため、関数 prg2CtrlG0 を足す（O57zh4h には無い。prg2_equiv_d46.js が確かめる）。
#  ほかは変えない。ゲームのコード（O57zh4h の HTML・headless172h）は変えない（headless172h を写し、写しの engine.js の中だけ置きかえる）。
#  使い方：python3 -I prg2_ctrl_g0.py <O57zh4h の zzci4r.js> <土台の engine.js（組み立てと同じ headless172g）> <辞書の dir> <headless172h> <作る headless172h0> <作業の dir>
import sys, os, shutil, subprocess, json, hashlib, glob, re
mod, base_eng, dic, hd, hd0, work = sys.argv[1:7]
here = os.path.dirname(os.path.abspath(__file__))
if os.path.exists(hd0): sys.exit('STOP もうある：' + hd0)
os.makedirs(work, exist_ok=True)
m0 = os.path.join(work, 'zzci4r_h0.js'); shutil.copyfile(mod, m0)
inv = os.path.join(dic, '..', '結果', 'prg0', 'inventory.json')
if not os.path.exists(inv): sys.exit('STOP 棚卸し 結果/prg0/inventory.json が無い')
os.makedirs(os.path.join(work, 'prg0'), exist_ok=True); shutil.copyfile(inv, os.path.join(work, 'prg0', 'inventory.json'))
# (1) 対照の辞書
d0 = os.path.join(work, 'dic')
if os.path.exists(d0): sys.exit('STOP もうある：' + d0)
shutil.copytree(dic, d0)
def rd(p):
    with open(p, encoding='utf-8', newline='') as f: L = f.read().split('\n')
    return [l for l in L if l != '']
have = set()
for d in ('新', '新2', '新3', '新4', '新5'):
    for p in sorted(glob.glob(os.path.join(d0, d, '文面_*.tsv'))):
        L = rd(p); h = L[0].split('\t'); iv = h.index('variantId')
        for l in L[1:]: have.add(l.split('\t')[iv])
removed, kept_ov, skipped_ov, skipped_ids = [], 0, 0, []
for p in sorted(glob.glob(os.path.join(d0, '新6', '文面_*.tsv'))): removed.append(os.path.relpath(p, d0)); os.remove(p)
if not removed: sys.exit('STOP 新6 に 文面_*.tsv が無い')
ovs = sorted(glob.glob(os.path.join(d0, '新6', '上書き_*.tsv')))
if not ovs: sys.exit('STOP 新6 に 上書き_*.tsv が無い')
for p in ovs:
    L = rd(p); h = L[0].split('\t'); iv = h.index('variantId'); out = [L[0]]
    for l in L[1:]:
        v = l.split('\t')[iv]
        if v in have: out.append(l); kept_ov += 1
        else: skipped_ov += 1; skipped_ids.append(v)
    open(p, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
DV = [l for l in open(mod, encoding='utf-8').read().split('\n') if l.startswith('const PRG2_DICT = ')][0].split('"')[1]
r = subprocess.run([sys.executable, '-I', os.path.join(here, 'prg2_build5.py'), base_eng, d0, m0, os.path.join(work, 'build'), '--dict', DV, '--new', '新,新2,新3,新4,新5,新6'], capture_output=True, text=True)
open(os.path.join(work, 'build5.log'), 'w', encoding='utf-8').write(r.stdout + r.stderr)
if r.returncode != 0: sys.exit('STOP prg2_build5 の誤り（build5.log）')
A = open(mod, encoding='utf-8').read().split('\n'); B = open(m0, encoding='utf-8').read().split('\n')
DATA = ('const PRG2_DICT ', 'const PRG2_BUILD ', 'const PRG2_NEW_MEANINGS ', 'const PRG2_NEW_VARIANTS ', 'const PRG2_NEAR ')
def pick(L, k):
    x = [s for s in L if s.startswith(k)]
    if len(x) != 1: sys.exit(f'STOP {k} が {len(x)} 行')
    return x[0]
ids = lambda L: [v['variantId'] if isinstance(v, dict) else v[0] for v in json.loads(pick(L, 'const PRG2_NEW_VARIANTS ')[len('const PRG2_NEW_VARIANTS = Object.freeze('):-2])]
try:
    vh, v0 = ids(A), ids(B)
except Exception as e:
    sys.exit('STOP PRG2_NEW_VARIANTS が読めない：' + str(e))
extra = sorted(set(v0) - set(vh))
if extra: sys.exit('STOP 対照の文面が O57zh4h の部分集合でない：' + ','.join(extra[:20]))
rep = []
for k in DATA:
    a, b = pick(A, k), pick(B, k)
    if k == 'const PRG2_DICT ' and a != b: sys.exit('STOP 辞書の版の文字がちがう：' + a + ' / ' + b)
    if a != b: rep.append([a, b])
# (2) PRG2_TPL_FB の D46 の項目：PAIR-07 の行（D45 の終わり）から ABE-08 の行（D46 の終わり）までを、PAIR-07 の行を D45 の形（' });' で閉じる）にして置きかえる
i0 = [i for i, s in enumerate(A) if s.startswith("  'PAIR-07-1': { brk: true }")]
i1 = [i for i, s in enumerate(A) if "'ABE-08': { atoms: ['behind'] } });" in s]
if len(i0) != 1 or len(i1) != 1 or not (i0[0] < i1[0] <= i0[0] + 40): sys.exit(f'STOP PRG2_TPL_FB の D46 の区間が見つからない {i0} {i1}')   # D46 の追記 4 の項目（約 20 行）をふくむ
blk = A[i0[0]:i1[0] + 1]
if not blk[0].endswith("'PAIR-07-5': { brk: true },"): sys.exit('STOP PAIR-07 の行の形がちがう')
fbKeys = sorted(set(re.findall(r"'([A-Z]+-\d+(?:-\d+)?)': \{ (?:relFirst|firstPitch|outer2|slowPrev|atoms: \['behind'\]|priorDiff|notPF|notPF2|notPFany|miss2)", '\n'.join(blk[1:]))))
rep.append(['\n'.join(blk), blk[0][:-1] + ' });  // 対照 headless172h0（試験のためだけ）：D46 の項目を外した'])
# (2) lastDep を D45 の形に
LD = "  const lastDep = mode !== 'record' && Array.isArray(R.rule[4]) && R.rule[4].some(c => PRG2_LAST_CONDS.has(c));   // D46 の (C)：前の球を読む条件の全部"
if A.count(LD) != 1: sys.exit('STOP lastDep の行が見つからない')
rep.append([LD, "  const lastDep = mode !== 'record' && Array.isArray(R.rule[4]) && R.rule[4].includes('last');   // 対照 headless172h0：D45 の形"])
SKL = [s for s in A if "if (lastDep && (lastOnly || X.prevClaim.has(id)) && F() && F().pF) { skipped++; skc('last'); PRG2_ST.claimSkip++; PRG2_ST.lastForced++; return; }" in s]   # D46 の追記 3 の形（追記 7：skc('last') をふくむ）
if len(SKL) != 1: sys.exit(f'STOP lastDep の除外の行が {len(SKL)} 行')
rep.append([SKL[0], SKL[0].replace('if (lastDep && (lastOnly || X.prevClaim.has(id)) && F() && F().pF)', 'if (lastDep && F() && F().pF)').split('   // D46')[0] + '   // 対照 headless172h0：D45 の形（prevClaim なし）'])
# D46 の追記 5（試験の前に足した）：前の前の球・打席の流れの除外の行（lastForced2）を対照では外す（D45 には無い。lastDepV・lastDepAny の行は残しても効かない）
SK2 = [s2 for s2 in A if 'PRG2_ST.lastForced2++; return; }' in s2]
if len(SK2) != 1: sys.exit(f'STOP lastForced2 の除外の行が {len(SK2)} 行')
rep.append([SK2[0], '    // 対照 headless172h0：D46 の追記 5 の lastForced2 の除外は外した'])
# D46 の追記 4：PRG2_SKIP_TPL に足した HISTORY-03・XPITCH-09・XREACT-08 の 11 文面を外し、D45 の形（'TSU-13']); で閉じる）にもどす
# D46 の追記 6（試験の前に足した）：PRG2_SKIP_TPL の追記 6 の 7 文面（HID-02・YAN-10・POWER-05-1〜5）も外す（区間は追記 4 の行のあとの 3 行。終わりは ']);'）
k0 = [i for i, s in enumerate(A) if s.endswith("'XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13',")]
if len(k0) != 1 or not A[k0[0] + 3].startswith("  'HISTORY-03-1'") or not A[k0[0] + 6].startswith("  'HID-02'") or not A[k0[0] + 6].endswith("]);"): sys.exit('STOP PRG2_SKIP_TPL の追記 4・6 の区間が見つからない')
skipAdded = re.findall(r"'([A-Z]+-\d+(?:-\d+)?)'", A[k0[0] + 3] + A[k0[0] + 6])
if len(skipAdded) != 18: sys.exit(f'STOP PRG2_SKIP_TPL の追記 4・6 の文面が {len(skipAdded)} 個（18 のはず）')
rep.append(['\n'.join(A[k0[0]:k0[0] + 7]), A[k0[0]][:-1] + ']);  // 対照 headless172h0：D46 の追記 4 の 11 文面・追記 6 の 7 文面を外した'])
# D46 の追記 6（試験の前に足した）：断りの文（PRG2_HIDE_TEXT・hide）と条件で選ぶ守り（oldForced・lastForcedOld）を外し、D45 の形（記録の文にもどる）にする。PRG2_HIDE_TEXT は対照に無い（equiv が確かめる）
def one(pred, what):
    x = [s2 for s2 in A if pred(s2)]
    if len(x) != 1: sys.exit(f'STOP {what} の行が {len(x)} 行')
    return x[0]
rep.append([one(lambda s2: s2.startswith("const PRG2_HIDE_TEXT = "), 'PRG2_HIDE_TEXT'), '// 対照 headless172h0：D46 の追記 6 の断りの文は外した'])
rep.append([one(lambda s2: s2.startswith("  let ofv; const oldForced = "), 'oldForced'), '  // 対照 headless172h0：D46 の追記 6 の条件で選ぶ守りは外した'])
rep.append([one(lambda s2: s2.startswith("  const hide = (why, hc) => { PRG2_ST.hide++;"), 'hide'), '  // 対照 headless172h0：D46 の追記 6 の断りの文は外した'])
rep.append([one(lambda s2: s2.startswith("  if (!lab) { PRG2_ST.fbSlots++; if (mode !== 'record') { const hc = PRG2_SKIP_TPL.has(T.id) ? 'skip' : oldForced() ? 'guard' : prg2TplFb(T.id, null, rc, phase) ? 'flag' : null; if (hc) return hide('slots', hc); }"), 'slots の断りの文'), "  if (!lab) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }   // 対照 headless172h0：D45 の形"])
LP = one(lambda s2: s2.startswith("  for (const tp of R.rule[6]) { const V = X.tpl.get(tp[0]);") and " if (oldForced()) { skipped++; skc('guard'); PRG2_ST.lastForcedOld++; continue; }" in s2, '既存の文面の輪')
rep.append([LP, LP.replace(" if (oldForced()) { skipped++; skc('guard'); PRG2_ST.lastForcedOld++; continue; }", '', 1)])
NC = one(lambda s2: s2.startswith("  if (!cands.length) { if (skipped) { PRG2_ST.fbSkip++; return mode !== 'record' ? hide('skip')"), '候補なしの断りの文')
rep.append([NC, "  if (!cands.length) { if (skipped) { PRG2_ST.fbSkip++; return { ...base, why: 'skip' }; } PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }   // 対照 headless172h0：D45 の形"])
rep.append(['const PRG2_V = ', None])
shutil.copytree(hd, hd0)
p = os.path.join(hd0, 'engine.js'); s = open(p, encoding='utf-8').read()
for a, b in rep:
    if b is None:
        L = [l for l in s.split('\n') if l.startswith(a)]
        if len(L) != 1: shutil.rmtree(hd0); sys.exit(f'STOP engine.js に PRG2_V の行が {len(L)} 回')
        s = s.replace(L[0] + '\n', 'function prg2CtrlG0() { return 1; }  // 対照 headless172h0（試験のためだけ）\n' + L[0] + '\n', 1); continue
    n = s.count(a + '\n')
    if n != 1: shutil.rmtree(hd0); sys.exit(f'STOP engine.js に {n} 回（1回のはず）：{a[:60]!r}')
    s = s.replace(a + '\n', b + '\n')
open(p, 'w', encoding='utf-8').write(s)
chk = subprocess.run(['node', '--check', p], capture_output=True, text=True)
if chk.returncode != 0: shutil.rmtree(hd0); sys.exit('STOP 対照の engine.js が構文の誤り：' + chk.stderr[:400])
info = {'hd': os.path.basename(hd), 'hd0': os.path.basename(hd0), 'replaced': len(rep), 'variantsNew': {'h': len(vh), 'h0': len(v0)}, 'onlyH': sorted(set(vh) - set(v0)),
        'removedTsv': removed, 'overlayKept': kept_ov, 'overlaySkipped': skipped_ov, 'overlaySkippedIds': skipped_ids, 'fbKeysRemoved': fbKeys, 'skipTplRemoved': skipAdded,
        'engineSha': {'h': hashlib.sha256(open(os.path.join(hd, 'engine.js'), 'rb').read()).hexdigest()[:16], 'h0': hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]}}
json.dump(info, open(os.path.join(work, 'ctrl_h0.json'), 'w'), ensure_ascii=False, indent=1)
print('PRG2_CTRL_G0', json.dumps({k: (v if k not in ('onlyH', 'overlaySkippedIds') else len(v)) for k, v in info.items()}, ensure_ascii=False))
