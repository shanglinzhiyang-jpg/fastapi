# CI4 第2段.2c-1 の追加2（試験の前）：図の印が区画の打率の数字に重ならないようにする。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22c1c.py <mods_f1>：mods_f1 の tm_O53_99_zzci4a.js をその場で直す（直す前の文字が1か所だけにあることを確かめる）。
# 描く処理（dotZone・K.line）から数えた重なり：
#  (1) 黄色の破線の十字の横の腕 13〜17：K.line の太さ 2 は点の左右に1ドットずつ塗る。中の 9 区画の中心は x=56.5 などの半ドットで、Math.round で右へ寄るので、
#      左の腕が数字の四角（中心±12.5）に1ドット入る（例：数字 [44,69)、腕 [39,45)）。→ 横の腕を 14〜18 にする（[38,44) と [70,76)。数字の外）。
#  (2) 十字の中心が LEAD_ZONES の点（外の4つの帯では、描いた帯の外か端：上の帯は y=51 で帯は 54〜78）だったので、帯の数字に腕が重なる。
#      → 十字の中心を、合意の枠と同じ「描いた区画（cell）の中心」にする。中の 9 区画は前と同じ点（57,102 など）。
#  (3) 左右の帯（幅 24）は、数字（3 桁で幅 19）のまわりに 3 ドットあけた枠が入らない。→ 幅 34 未満の区画は、枠を区画の縁（内側 0）に描き、内側の暗い縁を描かない。
import sys, os
d = sys.argv[1]
F = os.path.join(d, 'tm_O53_99_zzci4a.js'); s = open(F, encoding='utf-8').read()
if 'cw0>=34?3:0' in s: sys.exit('ALREADY')
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('FIX_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
one("{ const [cx0,cy0,cw0,ch0]=cell(shown.agreed.z).map(Math.round), i=3; K.box(cx0+i-1,cy0+i-1,cw0-2*i+2,ch0-2*i+2,OUT); K.box(cx0+i,cy0+i,cw0-2*i,ch0-2*i,'#a5eeee'); K.box(cx0+i+1,cy0+i+1,cw0-2*i-2,ch0-2*i-2,'#a5eeee'); K.box(cx0+i+2,cy0+i+2,cw0-2*i-4,ch0-2*i-4,OUT); }",
    "{ const [cx0,cy0,cw0,ch0]=cell(shown.agreed.z).map(Math.round), i=cw0>=34?3:0; /* 幅 34 未満（左右の帯）は縁に描き、内側の暗い縁なし（数字にかからない） */ K.box(cx0+i-1,cy0+i-1,cw0-2*i+2,ch0-2*i+2,OUT); K.box(cx0+i,cy0+i,cw0-2*i,ch0-2*i,'#a5eeee'); K.box(cx0+i+1,cy0+i+1,cw0-2*i-2,ch0-2*i-2,'#a5eeee'); if(i)K.box(cx0+i+2,cy0+i+2,cw0-2*i-4,ch0-2*i-4,OUT); }", 'frame')
one("{ const uv=LEAD_ZONES[shown.initial.z],x=Math.round(zx+uv[0]*zw),cy=Math.round(zy+uv[1]*zh);\n            for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(x+dir*13,cy,x+dir*17,cy,ink,th);K.line(x,cy+dir*8,x,cy+dir*12,ink,th);} }",
    "{ const [qx,qy,qw,qh]=cell(shown.initial.z).map(Math.round),x=Math.round(qx+qw/2),cy=Math.round(qy+qh/2); /* 十字の中心＝描いた区画の中心（合意の枠と同じ）。横の腕 14〜18（太さ 2 で数字の四角に入らない） */\n            for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(x+dir*14,cy,x+dir*18,cy,ink,th);K.line(x,cy+dir*8,x,cy+dir*12,ink,th);} }", 'cross')
open(F, 'w', encoding='utf-8').write(s); print('FIX22C1C_OK')
