// fix22 の wrapT を取り出して、守る言葉の途中で折らないかを試す（字の幅：全角＝sz、半角＝sz/2 の仮の幅）
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.indexOf("const NOHEAD='。、"),b=src.indexOf("/* CI4 第1段.2 B-6：行の字の大きさ");
let code=src.slice(a,b).trim(); if(code.endsWith(';'))code=code.slice(0,-1);
const K={tw:(t,sz)=>Array.from(t).reduce((s,c)=>s+(c.charCodeAt(0)<256?(sz||16)/2:(sz||16)),0)};
const wrapT=new Function('K',code+';return wrapT;')(K);
const TERMS=['最初のサイン','投手の代案','投手の第1希望','捕手リードAI','判断根拠'];
const texts=['理由：捕手リードAIは最初のサインで外角の直球を要求し、投手の代案は内角のスライダー、投手の第1希望はフォーク。判断根拠は前の打席の結果。',
 '合意　直球・外角低め　首振り1回（最初のサインと同じ）／投手の第1希望　スライダー・内角高め','　直球・内角高め（最初のサインと同じ）','前の打席：山田への最後の球。最初のサイン（捕手）　直球・外角低め'];
let bad=0,n=0;
for(const t of texts)for(let w=120;w<=300;w+=4)for(const sz of [16,20]){const L=wrapT(t,w,sz);n++;if(L.join('')!==t){console.log('LOST',w,sz,L);bad++;}
 for(let i=0;i+1<L.length;i++){const j=L[i]+L[i+1];for(const tm of TERMS){let p=j.indexOf(tm);while(p>=0){if(p<L[i].length&&p+tm.length>L[i].length&&K.tw(tm,sz)<=w){bad++;if(bad<8)console.log('SPLIT',w,sz,JSON.stringify(L[i]),JSON.stringify(L[i+1]));}p=j.indexOf(tm,p+1);}}}
 for(const l of L){if(K.tw(l,sz)>w&&Array.from(l).length>1){bad++;if(bad<12)console.log('WIDE',w,sz,l);}}}
console.log('cases',n,'bad',bad);
