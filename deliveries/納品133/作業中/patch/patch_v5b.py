# 納品133：版 5 の説明の記録の直し（判断は変えない）。
# 版 4 では、続ける規則（hm）の条件が defer の前から空のとき、前の判断の defer の記録（cur.dfr）が残り、確定の理由が「defer」になることがあった。
# 版 5 では、hm を作るたびに defer の記録（dfr・kp）を消してから作りなおす（確定の理由・dfr・kp が、その判断のものになる）。版 1〜4 は変えない。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = "        if (ASC(C, 'defer') && hm.length) hm = this._ascDefer(C, b, hm);"
b = "        if (SV(C) >= 5) { cur.dfr = null; cur.dkp = null; } /* 版 5（納品133）：記録をこの判断のものにする（判断には使わない） */\n" + a
n = s.count(a)
if n != 1: raise SystemExit(f'置きかえ元が {n} 個')
s = s.replace(a, b); open(p, 'w', encoding='utf-8').write(s); print('ok v5b')
