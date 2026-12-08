import sys
from PIL import Image, ImageChops
import numpy as np
d=sys.argv[1]
for name in sys.argv[2:]:
    ims=[np.asarray(Image.open(f"{d}/{name}_{i}.png").convert('RGB')).astype(int) for i in range(5)]
    h=ims[0].shape[0]
    # rows identical across all
    diff=np.zeros(h,bool)
    for i in range(1,5):
        diff|= (np.abs(ims[i]-ims[0]).sum(axis=(1,2))>0)
    rows=np.where(diff)[0]
    print(name, 'h',h,'diff rows', rows.min() if len(rows) else None, rows.max() if len(rows) else None)
    # estimate shift between consecutive
    top,bot=rows.min(),rows.max()
    for i in range(4):
        a=ims[i][top:bot+1]; b=ims[i+1][top:bot+1]
        best=None
        for s in range(0,bot-top-50):
            n=bot-top+1-s
            e=np.abs(a[s:]-b[:n]).mean()
            if best is None or e<best[1]: best=(s,e)
        print('  shift',i,'->',i+1,best)
