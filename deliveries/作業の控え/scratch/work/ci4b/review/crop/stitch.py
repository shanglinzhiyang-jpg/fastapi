import sys
from PIL import Image, ImageChops
import numpy as np
base='data/photos_c2/'
def win(ver,sc,w):
    a=np.asarray(Image.open(base+f'{ver}_{sc}_{w}_0.png').convert('RGB')).astype(int)
    b=np.asarray(Image.open(base+f'{ver}_{sc}_{w}_1.png').convert('RGB')).astype(int)
    d=np.abs(a-b).sum(axis=(1,2))
    rows=np.where(d>0)[0]
    return rows.min(), rows.max()
def stitch(ver,sc,w):
    y0,y1=win(ver,sc,w)
    ims=[Image.open(base+f'{ver}_{sc}_{w}_{k}.png').convert('RGB') for k in range(5)]
    W=ims[0].size[0]
    H=(y1-y0+1)+350*4
    out=Image.new('RGB',(W,H))
    for k,im in enumerate(ims):
        out.paste(im.crop((0,y0,W,y1+1)),(0,350*k))
    return out,(y0,y1)
for ver in ['O57zd3','O57zd1']:
    for sc in sys.argv[1].split(','):
        for w in sys.argv[2].split(','):
            try:
                o,wnd=stitch(ver,sc,w)
            except FileNotFoundError:
                continue
            o.save(f'crop/st_{ver}_{sc}_{w}.png')
            print(ver,sc,w,wnd,o.size)
