# 納品132：版 4（ASC）の部品の既定を、採用の決め方（設計と合格基準 5.）の結果に合わせる。patch_v4d.py の後に当てる。
# 版 4 のときだけ動く（版 1〜3 の判断は変えない）。採らなかった部品は既定で切り、searchOptions で true と書いたときだけ使う。
# 採った部品は今までどおり既定で使い、false で切れる。判断の中身（規則）は変えない。
# DEF は調整用の比べ（t2、res/t2/adopt.json）の採否から決める。値は調べ_132-3.md §6 に書いた。
import sys
DEF = {'laGate': False, 'defer': False, 'dep': False, 'modes': False, 'stage': False, 'injWait': True}  # t2：5 つの部品は採らない（調べ_132-3.md §6）。injWait は採った部品だけの G で W-reg を流しなおして決める（§6。採らないときは False にする）
if DEF is None: raise SystemExit('DEF（採否）がまだ書かれていない')
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
js = lambda b: 'true' if b else 'false'
ascd = ', '.join(f"{k}: {js(DEF[k])}" for k in ['laGate', 'defer', 'dep', 'modes', 'stage'])
reps = [
 ("  const ascOpts = a => { const o = {}; for (const k of ASCK) o[k] = !(a && a[k] === false); return o; };",
  "  const ASCD = { " + ascd + " }; /* 版 4 の既定（納品132 の採用の決め方 5. の結果。patch_v4e） */\n"
  "  const ascOpts = a => { const o = {}; for (const k of ASCK) o[k] = a && typeof a[k] === 'boolean' ? a[k] : ASCD[k]; return o; };"),
]
if not DEF['injWait']:
    reps.append(("...(searchVersion >= 4 ? { injWait: SO.injWait !== false, asc: ascOpts(SO.asc) }",
                 "...(searchVersion >= 4 ? { injWait: SO.injWait === true, asc: ascOpts(SO.asc) }"))
for a, b in reps:
    n = s.count(a)
    if n != 1: raise SystemExit(f'置きかえ元が {n} 個：{a[:90]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps), DEF)
