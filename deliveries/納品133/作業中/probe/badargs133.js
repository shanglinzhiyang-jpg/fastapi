// 納品133 CMD-14 の一部（132 の badargs.js に版 5 の場合を足し、版 5 は受けつけ・版 6 は BAD_ARGS に直したもの）：版と searchOptions の受けつけ（BAD_ARGS）と、版の無い campaign.json が版 1 になること（コードの読み）。
// 使い方: node badargs.js <HD> <save> <spec.json> <tmpdir> <out.json>
const path=require('path'),fs=require('fs');const [HD,SAVE,SPEC,DIR,OUT]=process.argv.slice(2);const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const base=JSON.parse(fs.readFileSync(SPEC,'utf8'));delete base.searchVersion;delete base.searchOptions;const res=[];
 const cases=[['v1+searchOptions',{searchVersion:1,searchOptions:{lookahead:false}},'BAD_ARGS'],['v2+searchOptions',{searchVersion:2,searchOptions:{sample:false}},'BAD_ARGS'],
  ['v3+asc',{searchVersion:3,searchOptions:{asc:{laGate:false}}},'BAD_ARGS'],['v4+asc配列',{searchVersion:4,searchOptions:{asc:[1]}},'BAD_ARGS'],['v4+asc文字',{searchVersion:4,searchOptions:{asc:'x'}},'BAD_ARGS'],
  ['v6',{searchVersion:6},'BAD_ARGS'],['v5+asc配列',{searchVersion:5,searchOptions:{asc:[1]}},'BAD_ARGS'],['v5+asc文字',{searchVersion:5,searchOptions:{asc:'x'}},'BAD_ARGS'],['v5+searchOptions配列',{searchVersion:5,searchOptions:[1]},'BAD_ARGS'],['v5 asc 全部 false',{searchVersion:5,searchOptions:{asc:{laGate:false,defer:false,dep:false,modes:false,stage:false},injWait:false}},'ok'],['v5',{searchVersion:5},'ok'],['v4+searchOptions配列',{searchVersion:4,searchOptions:[1]},'BAD_ARGS'],['v4 asc 全部 false',{searchVersion:4,searchOptions:{asc:{laGate:false,defer:false,dep:false,modes:false,stage:false},injWait:false}},'ok'],
  ['v4',{searchVersion:4},'ok'],['v3',{searchVersion:3},'ok'],['版なし',{},'ok']];
 for(const [name,ov,want] of cases){const h=new DotHeadless({seed:1,quiet:true});h.loadSave(SAVE);const d=path.join(DIR,'b'+res.length);fs.rmSync(d,{recursive:true,force:true});
  const r=await h.run({command:'campaignStart',args:{...base,...ov,dir:d,overwrite:true,tries:0}});const code=r.ok===false?(r.error&&r.error.code):'ok';
  let sv=null;try{sv=JSON.parse(fs.readFileSync(path.join(d,'campaign.json'),'utf8')).spec.searchVersion;}catch(e){}
  res.push({name,want,got:code,pass:code===want,msg:r.ok===false?(r.error&&r.error.message||'').slice(0,120):null,specSearchVersion:sv});}
 fs.writeFileSync(OUT,JSON.stringify({pass:res.every(x=>x.pass),res},null,1));console.log(res.map(x=>`${x.pass?'PASS':'FAIL'} ${x.name} ${x.got}`).join('\n'));process.exit(0);})();
