import sys
from PIL import Image
import numpy as np
d,out=sys.argv[1],sys.argv[2]
for name in sys.argv[3:]:
    ims=[np.asarray(Image.open(f"{d}/{name}_{i}.png").convert('RGB')) for i in range(5)]
    h=ims[0].shape[0]
    diff=np.zeros(h,bool)
    for i in range(1,5):
        diff|= (np.abs(ims[i].astype(int)-ims[0].astype(int)).sum(axis=(1,2))>0)
    rows=np.where(diff)[0]; T,B=rows.min(),rows.max()
    W=ims[0].shape[1]
    T={780:854,720:788,640:695}[W]; B={780:1411,720:1305,640:1053}[W]
    S=350
    H=B-T+1
    total=4*S+H
    canvas=np.zeros((total,ims[0].shape[1],3),np.uint8)
    for y in range(total):
        best=None
        for i in range(5):
            r=y-i*S
            if 0<=r<H:
                m=min(r,H-1-r)
                if best is None or m>best[0]: best=(m,i,r)
        canvas[y]=ims[best[1]][T+best[2]]
    Image.fromarray(canvas).save(f"{out}/{name}_st.png")
    Image.fromarray(canvas[:1100]).save(f"{out}/{name}_sa.png")
    Image.fromarray(canvas[900:]).save(f"{out}/{name}_sb.png")
    print(name,T,B,total)
