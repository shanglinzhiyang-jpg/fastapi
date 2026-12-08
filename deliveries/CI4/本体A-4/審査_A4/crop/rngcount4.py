# コメントを除いて、乱数・時計の呼び出しを数える（読むだけ）
import sys, re
def strip(src):
    out=[]; i=0; n=len(src); st=None
    while i<n:
        c=src[i]
        if st is None:
            if src.startswith('//',i):
                j=src.find('\n',i); i = n if j<0 else j; continue
            if src.startswith('/*',i):
                j=src.find('*/',i+2); i = n if j<0 else j+2; continue
            if c in '"\'`': st=c
            out.append(c); i+=1
        else:
            out.append(c)
            if c=='\\': out.append(src[i+1:i+2]); i+=2; continue
            if c==st: st=None
            i+=1
    return ''.join(out)
pats=['Math.random','RND(','gauss(','chance(','sRand(','duelRandom','baseballRandom','lg.','ps.rng','Date.now','performance.now','__rawNow','new Date','WeakRef','crypto']
for f in sys.argv[1:]:
    s=strip(open(f,encoding='utf-8').read())
    print(f.split('/')[-1], {p:s.count(p) for p in pats})
