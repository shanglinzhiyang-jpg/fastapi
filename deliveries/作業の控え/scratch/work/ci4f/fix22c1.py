# CI4 第2段.2c-1：球跡タブ・分析タブの画面の直し（計画 work/ci4f/CI4_S2_2c1_PLAN.md の H1〜H7）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22c1.py <mods_e5> <mods_f1>：mods_e5 を写して mods_f1 を作り、tm_O53_99_zzci4a.js の画面の部分を置きかえる（どれも1か所だけにあることを確かめる）。
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): sys.exit('EXISTS ' + dst)
shutil.copytree(src, dst)
F = os.path.join(dst, 'tm_O53_99_zzci4a.js'); s = open(F, encoding='utf-8').read()
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('FIX_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
# H5(ii)：注のまとまり（助詞で行を始めない）
one("nPut(['※色・内外は、', 'いまの打者 ', lvName(V, e.bid), 'に合わせた']);",
    "nPut(['※色・内外は、', 'いまの打者 ', lvName(V, e.bid) + 'に合わせた']); /* CI4 第2段.2c-1 H5(ii)：「に合わせた」で行を始めない（名前とまとめる） */", 'H5ii')
# H1・H4：図の下の十字の凡例の2行をやめ（行そのものに印を付ける）、球の順の点線の凡例を足す
a0 = s.index("        if (shown) { const lgx = bx + 20, lgy = ly + 8;")
a1 = s.index("\n", a0)
old = s[a0:a1]
if s.count(old) != 1 or "'＝合意（同じ所）'" not in old: sys.exit('FIX_FAIL H1 legend')
s = s[:a0] + "        /* CI4 第2段.2c-1 H1・H4：十字の凡例の2行は、下の行（最初のサイン・合意）の頭の印に移した。ここには球の順の点線（dotPitches が描く灰色の1ドットの点線）の凡例を出す（2球以上のときだけ。色・形は同じ） */\n        if (seq.length >= 2) { K.line(bx + 10, ly + 8, bx + 30, ly + 8, '#8c97b8', 1, 1); K.text('＝投げた順', bx + 36, ly, P.t3, { size: 16 }); ly += 22; }" + s[a1:]
# H2：合意の印＝区画を囲む水色の枠（数字を隠さない）。最初のサインの黄色の破線の十字は暗い縁を付け、横の腕を数字の外へ
one("""        if(shown) {
          for(const [target,size,ink,dash] of [[shown.initial,12,'#f5c956',true],[shown.agreed,6,'#a5eeee',false]]){
            const uv=LEAD_ZONES[target.z],x=Math.round(zx+uv[0]*zw),cy=Math.round(zy+uv[1]*zh);
            if(dash){for(const dir of [-1,1]){K.line(x+dir*size,cy,x+dir*(size-4),cy,ink,2);K.line(x,cy+dir*size,x,cy+dir*(size-4),ink,2);}}
            else {K.line(x-size,cy,x+size,cy,ink,2);K.line(x,cy-size,x,cy+size,ink,2);}
          }
        }""", """        if(shown) { /* CI4 第2段.2c-1 H2：合意＝その区画を囲む水色の枠（2 ドット、区画の内側に 3 ドットあけ、外と内に暗い縁）。区画の打率の数字を隠さない。最初のサイン＝黄色の破線の十字（暗い縁。横の腕は中心から 13〜17、縦の腕は 8〜12 で数字の外） */
          const OUT='#050914', cell=z=>{if(z<9)return[zx+(z%3)*zw/3,zy+Math.floor(z/3)*zh/3,zw/3,zh/3];if(z===9)return[zx,zy-r,zw,r];if(z===10)return[zx,zy+zh,zw,r];if(z===11)return[zx-r,zy,r,zh];return[zx+zw,zy,r,zh];};
          { const [cx0,cy0,cw0,ch0]=cell(shown.agreed.z).map(Math.round), i=3; K.box(cx0+i-1,cy0+i-1,cw0-2*i+2,ch0-2*i+2,OUT); K.box(cx0+i,cy0+i,cw0-2*i,ch0-2*i,'#a5eeee'); K.box(cx0+i+1,cy0+i+1,cw0-2*i-2,ch0-2*i-2,'#a5eeee'); K.box(cx0+i+2,cy0+i+2,cw0-2*i-4,ch0-2*i-4,OUT); }
          { const uv=LEAD_ZONES[shown.initial.z],x=Math.round(zx+uv[0]*zw),cy=Math.round(zy+uv[1]*zh);
            for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(x+dir*13,cy,x+dir*17,cy,ink,th);K.line(x,cy+dir*8,x,cy+dir*12,ink,th);} }
        }""", 'H2')
# 行の頭の印（H1）：lineI・lineKVI を足す（line・lineKV と同じ折り返し。印の分 20 ドット右から書く）
one("const lineKV=(a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-22)line(a+'　'+b,col,sz);else{line(a,col,sz);line('　'+b,col,sz);}};",
    "const lineKV=(a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-22)line(a+'　'+b,col,sz);else{line(a,col,sz);line('　'+b,col,sz);}};"
    "/* CI4 第2段.2c-1 H1：行の頭に図の印（first＝黄色の破線の十字、agreed＝水色の枠）を描き、文字は 30 ドットから。図の印と同じ色・形（小さくしたもの） */"
    "const ico=(k,cx,cy)=>{const OUT='#050914';if(k==='first'){for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(cx+dir*3,cy,cx+dir*7,cy,ink,th);K.line(cx,cy+dir*3,cx,cy+dir*7,ink,th);}}else if(k==='agreed'){K.box(cx-7,cy-7,15,15,OUT);K.box(cx-6,cy-6,13,13,'#a5eeee');K.box(cx-5,cy-5,11,11,'#a5eeee');K.box(cx-4,cy-4,9,9,OUT);}},"
    "lineI=(k,t,col,sz)=>{wrapT(t,W-42,sz).forEach((part,i)=>{if(i===0&&k)ico(k,18,y2+(sz?Math.round(sz/2):8)+1);K.text(part,30,y2,col||P.ink,sz?{size:sz}:undefined);y2+=sz?sz+5:21;});},"
    "lineKVI=(k,a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-42)lineI(k,a+'　'+b,col,sz);else{lineI(k,a,col,sz);lineI(null,'　'+b,col,sz);}};", 'H1 helpers')
# H6(ii)：項目名
one("line(pre+lvName(V,who.pid)+' × '+(catcher?lvName(V,catcher):'捕手')+'　'+num(fielding.pc)+'球　'+num(V.cnt?.b)+'－'+num(V.cnt?.s),P.t2);",
    "line(pre+'投手 '+lvName(V,who.pid)+' × 捕手 '+(catcher?lvName(V,catcher):'未記録')+'　'+CI4_PCL+num(fielding.pc)+'　カウント'+num(V.cnt?.b)+'－'+num(V.cnt?.s),P.t2);/* CI4 第2段.2c-1 H6(ii)：項目名を付けた（値は前と同じ） */", 'H6ii')
# H5(i)・H1・H3：CI4 の行
one("if(ci4L){if(ci4Last)line('前の打席：'+lvName(V,ci4Last.bid)+'への最後の球',P.t2);lineKV((d?'次球の':'直近の')+ci4L.rows[0].label,ci4L.rows[0].v,P.warn);for(const r of ci4L.rows.slice(1)){/* B-6：「投手の代案」の行は、16 ドットでは「案」の字が詰まって読めないので 20 で描く（out/ci4b/font/daian_sizes_x3.png） */lineKV(r.label,r.v,r.k==='actual'?P.ink:null,r.k==='alt'?20:undefined);",
    "if(ci4L){if(ci4Last)line('前の打席：'+lvName(V,ci4Last.bid)+'への最後の球（内外は'+lvName(V,ci4Last.bid)+'から見て）',P.t2);/* CI4 第2段.2c-1 H5(i)・H1：合意の行は水色（図の合意の枠と同じ）で頭に枠の印、最初のサインの行は頭に黄色の破線の十字。同じ区画なら合意の行に一言 */lineKVI('agreed',(d?'次球の':'直近の')+ci4L.rows[0].label,ci4L.rows[0].v+(shown.initial.z===shown.agreed.z?'（図では最初のサインと同じ所）':''),'#a5eeee');for(const r of ci4L.rows.slice(1)){/* B-6：「投手の代案」の行は、16 ドットでは「案」の字が詰まって読めない。第2段.2c-1 H3：20 → 18（18 で読める。out/ci4b/font/daian_sizes_x3.png）。値が「なし」「—…」のときは灰色 */if(r.k==='first'){lineKVI('first',r.label,r.v,null);continue;}lineKV(r.label,r.v,r.k==='actual'?P.ink:r.k==='alt'&&/^(なし|—)/.test(r.v)?P.t2:null,r.k==='alt'?18:undefined);", 'H1 rows')
one("else{line((d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);\n          line('合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回');}",
    "else{/* CI4 第2段.2c-1 H1：CI4 の行が無いときも、行の頭に図の印 */lineI('first',(d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);\n          lineI('agreed','合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回'+(shown.initial.z===shown.agreed.z?'（図では要求と同じ所）':''),'#a5eeee');}", 'H1 old rows')
# H6(i)：リードの型を2行に
one("line(/* CI4 第2段.2a（U-2 の見なおし5回目の指摘5）：見出し「リードの型」を付け、型の説明をかっこに入れた。中身（型・説明・打席）は同じ */'リードの型　'+LEAD_STYLES[shown.style][0]+'型（'+LEAD_STYLE_MSG[shown.style]+'） ／ '+stWho+'の第'+num(shown.stage,1)+'打席',P.t2);",
    "{/* CI4 第2段.2a（U-2 の見なおし5回目の指摘5）：見出し「リードの型」を付け、型の説明をかっこに入れた。第2段.2c-1 H6(i)：型と打席を2行に分けた（中身は同じ） */line('リードの型　'+LEAD_STYLES[shown.style][0]+'型（'+LEAD_STYLE_MSG[shown.style]+'）',P.t2);line('打席　'+stWho+'の第'+num(shown.stage,1)+'打席',P.t2);}", 'H6i')
# 「球数」の名前（H6(ii)。H-T9(d) の確かめで変えるときはここだけ）
one("// ---- C2：球跡タブの配球の段", "const CI4_PCL = '球数';   // CI4 第2段.2c-1 H6(ii)：行の球数の名前（計画 H-T9(d)）\n// ---- C2：球跡タブの配球の段", 'PCL')
# H7：分析タブの左の列の短い名前の字を少し小さく（折らないまま列を細く。11px 以上）
one("#npb-ai-strategy .ci4-nw{white-space:nowrap}`;", "#npb-ai-strategy .ci4-nw{white-space:nowrap;font-size:.72rem;letter-spacing:-.01em}`;", 'H7')
open(F, 'w', encoding='utf-8').write(s); print('FIX22C1_OK')
