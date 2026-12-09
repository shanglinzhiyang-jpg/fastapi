# CI4 PRG2 PRG-2（計画 §10 D30）：zzci4r の速さの直しの前と後で、出る文が同じかを比べるための「直しの前」のヘッドレスを作る。
#  python3 -I prg2_equiv_mk.py hunks <直しの前の zzci4r.js> <直しの後の zzci4r.js> <hunks.json>
#     2つのモジュールの行の差（コードの行だけ。データの区間〔const PRG2_NEW_* の行〕に差があれば止める）を [後の塊, 前の塊] の並びに書く。
#     前にだけある行（削除）があれば止める（差しこむ場所を決められないので。D30 の直しは置きかえと足しだけ）。
#  python3 -I prg2_equiv_mk.py apply <hunks.json> <headless の dir（後）> <作る headless の dir（前）>
#     後の headless を写し、engine.js の中で、後の塊（ちょうど1回だけあること）を前の塊に置きかえる。ほかの所は変えない。
#  ゲームのコードは変えない（試験のための写し。納品しない）。書いた時刻はファイルの保存の時刻を見ること。
import sys, json, difflib, shutil, os, hashlib
def data_line(s): return s.startswith('const PRG2_NEW_') or s.startswith('const PRG2_DICT')
def hunks(pre, post, out):
    a = open(pre, encoding='utf-8').read().split('\n'); b = open(post, encoding='utf-8').read().split('\n')
    H = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == 'equal': continue
        A, B = a[i1:i2], b[j1:j2]
        if any(data_line(s) for s in A + B): sys.exit('STOP データの区間に差がある（コードだけを比べる道具）')
        if op == 'delete': sys.exit('STOP 前にだけある行がある（差しこむ場所を決められない）：' + repr(A[:2]))
        if op == 'insert':   # 後にだけある行：前の行（ちがわない）を1行つけて、塊を一意にする
            B = [b[j1 - 1]] + B; A = [b[j1 - 1]]
        H.append(['\n'.join(B), '\n'.join(A)])
    json.dump({'pre': os.path.basename(pre), 'post': os.path.basename(post), 'preSha': hashlib.sha256(open(pre, 'rb').read()).hexdigest(), 'hunks': H}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('HUNKS', len(H))
def apply(hj, hd, hd2):
    J = json.load(open(hj, encoding='utf-8'))
    if os.path.exists(hd2): sys.exit('STOP もうある：' + hd2)
    shutil.copytree(hd, hd2)
    p = os.path.join(hd2, 'engine.js'); s = open(p, encoding='utf-8').read()
    for B, A in J['hunks']:
        n = s.count(B)
        if n != 1: shutil.rmtree(hd2); sys.exit(f'STOP 後の塊が {n} 回（1回のはず）：{B[:80]!r}')
        s = s.replace(B, A)
    open(p, 'w', encoding='utf-8').write(s)
    print('APPLIED', len(J['hunks']), hd2)
if __name__ == '__main__':
    if sys.argv[1] == 'hunks': hunks(*sys.argv[2:5])
    elif sys.argv[1] == 'apply': apply(*sys.argv[2:5])
    else: sys.exit('usage')
