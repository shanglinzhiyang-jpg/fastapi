import sys, os
from PIL import Image
# usage: crop.py name y0 y1 [scale] [x0 x1]
P='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/ci4e/review/data/photos/'
O='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/ci4e/review/crop/'
name=sys.argv[1]; y0=int(sys.argv[2]); y1=int(sys.argv[3])
sc=float(sys.argv[4]) if len(sys.argv)>4 else 1.0
im=Image.open(P+name+'.png')
x0=int(sys.argv[5]) if len(sys.argv)>5 else 0
x1=int(sys.argv[6]) if len(sys.argv)>6 else im.width
y1=min(y1,im.height)
c=im.crop((x0,y0,x1,y1))
if sc!=1.0:
    c=c.resize((int(c.width*sc),int(c.height*sc)),Image.NEAREST)
out=O+f'{name}_{y0}_{y1}_{x0}_{x1}_{sc}.png'
c.save(out); print(out)
