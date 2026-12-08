import sys
from PIL import Image
import numpy as np
d,out=sys.argv[1],sys.argv[2]
for name in sys.argv[3:]:
    parts=[]
    for i in range(5):
        im=np.asarray(Image.open(f"{d}/{name}_{i}.png").convert('RGB'))
        parts.append(im[690:1058])
        parts.append(np.full((6,im.shape[1],3),(255,0,255),np.uint8))
    full=np.concatenate(parts)
    n=len(full)
    Image.fromarray(full[:3*374]).save(f"{out}/{name}_pa.png")
    Image.fromarray(full[3*374-374:]).save(f"{out}/{name}_pb.png")
    print(name,n)
