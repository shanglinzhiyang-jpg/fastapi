import sys, base64, io, json
from collections import deque
from PIL import Image
U, OUT = sys.argv[1], sys.argv[2]
def knock(im, thr=232):
    im = im.convert('RGBA'); w, h = im.size; px = im.load(); seen = bytearray(w*h); q = deque()
    def white(p): return p[3] > 0 and p[0] >= thr and p[1] >= thr and p[2] >= thr
    for x in range(w):
        for y in (0, h-1): q.append((x, y))
    for y in range(h):
        for x in (0, w-1): q.append((x, y))
    while q:
        x, y = q.popleft(); i = y*w+x
        if seen[i]: continue
        seen[i] = 1; p = px[x, y]
        if p[3] == 0 or white(p):
            px[x, y] = (255, 255, 255, 0)
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx, ny = x+dx, y+dy
                if 0 <= nx < w and 0 <= ny < h and not seen[ny*w+nx]: q.append((nx, ny))
    # 縁のなめらかさ：透明に接する明るい画素を半透明に
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] == 0: continue
            near = any(0 <= x+dx < w and 0 <= y+dy < h and px[x+dx, y+dy][3] == 0 for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))
            if near:
                m = min(p[0], p[1], p[2])
                if m > 180: px[x, y] = (p[0], p[1], p[2], max(40, int(255 * (255 - m) / 75)))
    return im
def fit(im, W, H):
    bb = im.getbbox(); im = im.crop(bb) if bb else im
    w, h = im.size; s = min(W / w, H / h, 1.0)
    return im.resize((max(1, round(w*s)), max(1, round(h*s))), Image.LANCZOS)
def durl(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
out = {}
oly = fit(Image.open(U + '/9d164d40-image.png').convert('RGBA'), 220, 110)
out['OLY'] = oly
# 暗い背景用：黒い輪を白に
d = oly.copy(); px = d.load()
for y in range(d.size[1]):
    for x in range(d.size[0]):
        p = px[x, y]
        if p[3] > 0 and max(p[0], p[1], p[2]) < 90: px[x, y] = (240, 244, 250, p[3])
out['OLY_D'] = d
out['P12'] = fit(knock(Image.open(U + '/3b4c248a-image.jpg')), 200, 160)
out['KYOKA'] = fit(knock(Image.open(U + '/067ab7df-image.png')), 240, 126)
res = {}
for k, im in out.items():
    im.save(f'{OUT}/{k}.png'); res[k] = durl(im); print(k, im.size, len(res[k]))
json.dump(res, open(f'{OUT}/logos.json', 'w'))
