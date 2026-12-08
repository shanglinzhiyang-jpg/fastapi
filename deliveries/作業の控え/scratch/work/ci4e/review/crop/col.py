import sys
from PIL import Image
import numpy as np
P='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/ci4e/review/data/photos/'
name=sys.argv[1]; x=int(sys.argv[2]); y0=int(sys.argv[3]); y1=int(sys.argv[4])
im=np.asarray(Image.open(P+name+'.png').convert('RGB')).astype(int)
prev=None
for y in range(y0,min(y1,im.shape[0])):
    c=tuple(im[y,x])
    if c!=prev:
        print(y,c)
        prev=c
