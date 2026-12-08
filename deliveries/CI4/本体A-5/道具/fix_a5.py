# CI4 本体A-5：headless-live.js（E1）と README.md（E2）の直し。計画 deliveries/CI4/本体A-5/CI4_BODY_A5_PLAN.md §1。
# 当てる所がちょうど1か所でなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix_a5.py <headlessDir>
import sys, os
d = sys.argv[1]
def fix(name, pairs):
    p = os.path.join(d, name); s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        n = s.count(a)
        if n != 1: sys.exit(f'{name}：当てる所が {n} か所：{a[:60]}')
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s); print('FIX_A5_OK', name, len(pairs))
fix('headless-live.js', [(
    "const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); const X = this.liveExportInning(opt), pre = L.pre || null;",
    "const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); const X = this.liveExportInning(opt), pre = L.pre || null; if (L.base && L.base.ci4m) X.base = { ...X.base, ci4m: L.base.ci4m }; /* 本体A-5 E1：同じエンジンの中のやり直しなので、CI4 の記録の印（試合采配を始めた時の物。liveExport・liveExportInning の答えには入れない）をここでだけ渡す。印が無いと shadow の記録が空になっていた（本体A-4〜headless157） */",
)])
fix('README.md', [(
    "`liveExport` で書き出した記録から `liveResume` したときは、同じエンジンでも新しいエンジンでも、shadow の記録は持ちこさない（記録は空から。書き出しに CI4 の記録の印を入れないため）。",
    "`liveExport` で書き出した記録から `liveResume` したときは、同じエンジンでも新しいエンジンでも、shadow の記録は持ちこさない（記録は空から。書き出しに CI4 の記録の印を入れないため）。`liveExportInning` の答えにも印を入れない。`liveRestoreInning` は同じエンジンの中のやり直しなので、印（試合采配を始めた時の物）を中で渡し、試合采配を始めた時の記録にもどしてから、作りなおした試合の球を記録する（試合采配の前の試合の記録は残る。本体A-5 で直した。本体A-4〔headless152z〕から headless157 までは、このとき記録が空になっていた。試合・セーブ・乱数は変わらない）。",
)])
