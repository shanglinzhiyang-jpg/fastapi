import sys
from PIL import Image
import numpy as np
P='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/ci4e/review/data/photos/'
name=sys.argv[1]; x=int(sys.argv[2]); y0=int(sys.argv[3]); y1=int(sys.argv[4])
thr=int(sys.argv[5]) if len(sys.argv)>5 else 25
im=np.asarray(Image.open(P+name+'.png').convert('RGB')).astype(int)
s=im[:,x,:].sum(axis=1)
ys=[]
for y in range(max(y0,4),min(y1,im.shape[0]-4)):
    nb=(s[y-4]+s[y+4])/2
    if s[y]-nb>thr and s[y]>=s[y-1] and s[y]>=s[y+1]:
        if ys and y-ys[-1]<=3: continue
        ys.append(y)
print(len(ys))
print(ys)
