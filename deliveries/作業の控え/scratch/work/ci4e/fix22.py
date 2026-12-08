# CI4 第2段.2a（O57ze2・headless152o）：球跡タブの十字の凡例（第1段.3 C-T9 の中の指摘）と、同じ欄・分析タブの軽い直し。
# 変えるのは work/ci4e/mods_e2/tm_O53_99_zzci4a.js だけ。どの置きかえも「ちょうど1回」あることを確かめる。
# 計画：work/ci4e/CI4_S2_2_PLAN.md §1。使い方：python3 -I fix22.py <モジュールのパス>
# 画面だけの直し。理由の検査の版 CI4_V は ci4-s2-1 のまま（ヘッドレスの答えを変えない）。乱数・保存・1035 の区間にはさわらない。
import sys
P = sys.argv[1]
s = open(P, encoding='utf-8').read()
def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, ('count', c, old[:120])
    s = s.replace(old, new)

assert "const CI4_V = 'ci4-s2-1';" in s

# ---- 2. ※の注：名前を「…」で切らない。幅に入らないときは語の切れ目で次の行へ。「色・内外」の注の言いかえ ----
rep("let ly = zy + zh + r + 26; if (zNote) { K.text(K.fit('※点＝' + lvName(V, zNote.bid) + 'への球', bw - 4), bx + 4, ly, P.warn, { size: 16 }); ly += 20; K.text(K.fit('※色・内外＝' + lvName(V, e.bid) + 'から', bw - 4), bx + 4, ly, P.warn, { size: 16 }); ly += 22; }",
    "let ly = zy + zh + r + 26; if (zNote) { /* CI4 第2段.2a（U-2 の見なおし5回目の指摘2）：注の名前を「…」で切らない。幅に入らないときは語の切れ目（まとまりの間）で次の行に送り、"
    "1つのまとまりが幅より長いときだけ字で折る。「※色・内外＝○○から」を「※色・内外は、いまの打者 ○○に合わせた」に言いかえた（意味は同じ：図の色・内外は今の打者の向き） */ "
    "const nW = bw - 4, nPut = tk => { const outL = []; let cur = ''; for (const t of tk) { if (cur && K.tw(cur + t, 16) > nW) { outL.push(cur); cur = ''; } "
    "if (!cur && K.tw(t, 16) > nW) { for (const ch of Array.from(t)) { if (cur && K.tw(cur + ch, 16) > nW) { outL.push(cur); cur = ''; } cur += ch; } } else cur += t; } if (cur) outL.push(cur); "
    "for (const l of outL) { K.text(l, bx + 4, ly, P.warn, { size: 16 }); ly += 20; } }; "
    "nPut(['※点＝', lvName(V, zNote.bid), 'への球']); nPut(['※色・内外は、', 'いまの打者 ', lvName(V, e.bid), 'に合わせた']); ly += 2; }")

# ---- 1. 十字の印の凡例（十字を描くときだけ） ----
rep("K.text('直球ならここ→実際', bx + 36, ly, P.t3, { size: 16 }); ly += 22;",
    "K.text('直球ならここ→実際', bx + 36, ly, P.t3, { size: 16 }); ly += 22;\n"
    "        /* CI4 第2段.2a（第1段.3 C-T9 の中の指摘＝U-2 の見なおし5回目の指摘1）：図の十字の印の凡例。十字を描くとき（shown があるとき）だけ出す。"
    "黄色の破線の十字＝最初のサイン（CI4 の段が無いときの行の名前は「要求」なのでそれに合わせる）、水色の十字＝合意。2つが同じ区画のとき（十字が重なる）は「合意（同じ所）」。"
    "色・形は下の十字の描き方と同じ。図の位置・大きさ・タップの範囲は変えない */\n"
    "        if (shown) { const lgx = bx + 20, lgy = ly + 8; for (const dir of [-1, 1]) { K.line(lgx + dir * 9, lgy, lgx + dir * 5, lgy, '#f5c956', 2); K.line(lgx, lgy + dir * 9, lgx, lgy + dir * 5, '#f5c956', 2); } "
    "K.text(ci4L ? '＝最初のサイン' : '＝要求', bx + 36, ly, '#f5c956', { size: 16 }); ly += 22; "
    "const lgy2 = ly + 8; K.line(lgx - 6, lgy2, lgx + 6, lgy2, '#a5eeee', 2); K.line(lgx, lgy2 - 6, lgx, lgy2 + 6, '#a5eeee', 2); "
    "K.text(shown.initial.z === shown.agreed.z ? '＝合意（同じ所）' : '＝合意', bx + 36, ly, '#a5eeee', { size: 16 }); ly += 22; }")

# ---- 3. 折り返しで、画面の言葉の途中で折らない ----
rep("BRK='、。・／　）」』】〉》：；！？ ',",
    "BRK='、。・／　）」』】〉》：；！？ ',"
    "/* CI4 第2段.2a（U-2 の見なおし5回目の指摘4）：画面の言葉（守る言葉）の途中では折らない。prtAt(a,i)＝配列 a の i 番目のあとで折ると守る言葉が分かれるなら、その言葉の始めの位置（無ければ -1） */"
    "PRTW=['最初のサイン','投手の代案','投手の第1希望','捕手リードAI','判断根拠'].map(x=>Array.from(x)),"
    "prtAt=(a,i)=>{for(const tm of PRTW){const n=tm.length;for(let p=Math.max(0,i-n+2);p<=i&&p+n<=a.length;p++){let ok=true;for(let q=0;q<n;q++)if(a[p+q]!==tm[q]){ok=false;break;}if(ok)return p;}}return -1;},")
# 文の全体を配列で持ち、今の行が文のどこから始まるか（g0）が分かるようにする（守る言葉が次の字より先まで続くときも分かる）
rep("wrapT=(t,w,sz)=>{const out=[];let cur='';for(const ch of Array.from(String(t))){if(cur&&K.tw(cur+ch,sz)>w){const ca=Array.from(cur);let bp=-1;",
    "wrapT=(t,w,sz)=>{const out=[];let cur='';const AL=Array.from(String(t));for(let kk=0;kk<AL.length;kk++){const ch=AL[kk];if(cur&&K.tw(cur+ch,sz)>w){const ca=Array.from(cur);let bp=-1;"
    "const g0=kk-ca.length,PL=i=>{const p=prtAt(AL,g0+i);return p<0?-1:p-g0;};")
# ひらがなと漢字・カタカナの境・開きかっこの前：守る言葉を分ける所は選ばない（例：最初の／サイン）
rep("if((HI(ca[i])&&KK(nx))||OPN.includes(nx)){bp=i;break;}",
    "if(((HI(ca[i])&&KK(nx))||OPN.includes(nx))&&PL(i)<0){bp=i;break;}")
# 折る所が見つからず、前の切り方（行の終わり、または行頭禁止の字の前）が守る言葉を分けるときは、その言葉の前で折る
rep("if(bp>=0&&bp<ca.length-1){out.push(",
    "if(bp<0){const ib=NOHEAD.includes(ch)&&cur.length>1?ca.length-2:ca.length-1,st=PL(ib);if(st>0)bp=st-1;}if(bp>=0&&bp<ca.length-1){out.push(")
# 最後の行を3字以上にするとき：守る言葉を分ける移し方は選ばない
rep("if(nl.length<3||NOHEAD.includes(nl[0])||K.tw(nl.join(''),sz)>w)continue;",
    "if(nl.length<3||NOHEAD.includes(nl[0])||K.tw(nl.join(''),sz)>w||prtAt(pa.concat(la),pa.length-j-1)>=0)continue;")

# ---- 4. リードの型の行に見出し ----
rep("if(LEAD_STYLES[shown.style])line(LEAD_STYLES[shown.style][0]+'型　'+LEAD_STYLE_MSG[shown.style]+' ／ '+stWho+'の第'+num(shown.stage,1)+'打席',P.t2);",
    "if(LEAD_STYLES[shown.style])line(/* CI4 第2段.2a（U-2 の見なおし5回目の指摘5）：見出し「リードの型」を付け、型の説明をかっこに入れた。中身（型・説明・打席）は同じ */"
    "'リードの型　'+LEAD_STYLES[shown.style][0]+'型（'+LEAD_STYLE_MSG[shown.style]+'） ／ '+stWho+'の第'+num(shown.stage,1)+'打席',P.t2);")

# ---- 5. 分析タブの表：左の列の短い名前（6字まで）を途中で折らない ----
rep("for (const tr of w.querySelectorAll('tbody tr')) Array.from(tr.children).forEach((td, j) => { const f = td.firstChild; if (j && f && f.nodeType === 3 && f.nodeValue.length > 14) td.classList.add('ci4-txt'); });",
    "for (const tr of w.querySelectorAll('tbody tr')) Array.from(tr.children).forEach((td, j) => { const f = td.firstChild; if (j && f && f.nodeType === 3 && f.nodeValue.length > 14) td.classList.add('ci4-txt'); "
    "/* CI4 第2段.2a（U-2 の見なおし5回目の指摘6）：左の列の短い名前（6字まで：球団名・選手名・「同じ打席」など）を途中で折らない。形成中の印など後ろの部品はそのまま。"
    "表は横に動かせる（はみ出せば案内が出る）ので情報は消えない。2回目の呼び出しでは最初の子が印の span なので包みなおさない */ "
    "if (!j && f && f.nodeType === 3 && f.nodeValue.trim() && Array.from(f.nodeValue.trim()).length <= 6) { const sp = document.createElement('span'); sp.className = 'ci4-nw'; td.insertBefore(sp, f); sp.appendChild(f); } });")
rep("#npb-ai-strategy .ci4-scroll{margin:.15rem 0;font-size:.7rem;color:#9fb0d8;text-align:right}`;",
    "#npb-ai-strategy .ci4-scroll{margin:.15rem 0;font-size:.7rem;color:#9fb0d8;text-align:right}\n#npb-ai-strategy .ci4-nw{white-space:nowrap}`;")

# ---- はじめの説明 ----
rep("//  ・切りかえ：window.__CI4_OFF が真なら、生中継の表示と AI戦略の監査の欄は元のまま（集計の関数・ヘッドレスの命令は読むだけなので残る）。\n",
    "//  ・切りかえ：window.__CI4_OFF が真なら、生中継の表示と AI戦略の監査の欄は元のまま（集計の関数・ヘッドレスの命令は読むだけなので残る）。\n"
    "//  ・第2段.2a（2026-12-07）：画面だけの直し。球跡タブの十字の凡例・※の注の折り返し・守る言葉の途中で折らない・リードの型の見出し・分析タブの表の左の列の短い名前を折らない。\n"
    "//    検査・集計・ヘッドレスの答えは同じ（CI4_V は ci4-s2-1 のまま）。\n")

open(P, 'w', encoding='utf-8').write(s)
print('fix22 OK', len(s))
