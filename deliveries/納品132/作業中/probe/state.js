// 納品132 選手の状態の調べ：自分の球団の試合を 1 つずつふつうに進め（試行はしない）、先発投手・ローテーション・打順（先発の野手）・捕手・疲労・調子・けが・一軍の顔ぶれを記録する
// 使い方: node state.js <HD> <save> <games> <out.json>
const path=require('path'),fs=require('fs');const [HD,SAVE,GAMES,OUT]=process.argv.slice(2);const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const h=new DotHeadless({seed:1,quiet:true});h.loadSave(SAVE);const B=h.ev('B'),Pp=h.ev('Pp');const N0=h._N(),my=h._myTeam(N0);const rows=[];
 const snap=()=>{const N=h._N(),S=N.S,T=N.L.teams[my];const ids=[...new Set([...(T.bat||[]),...(T.pit||[])])];const o={date:h._date(),done:+S.done,bat:(T.bat||[]).slice(),pit:(T.pit||[]).slice(),rot:JSON.parse(JSON.stringify(T.rot==null?null:T.rot)),fat:{},fm:{},inj:{},bG:{},bPA:{},bH:{},pGS:{},pG:{},pos:{}};
  for(const id of ids){const p=N.L.players[id];if(!p)continue;o.pos[id]=p.pos;o.inj[id]=+p.inj||0;const bs=S.bs[id]||[],ps=S.ps[id]||[];o.bG[id]=bs[B.G]||0;o.bPA[id]=bs[B.PA]||0;o.bH[id]=bs[B.H]||0;o.pGS[id]=ps[Pp.GS]||0;o.pG[id]=ps[Pp.G]||0;
   if(S.fat&&S.fat[id]!=null)o.fat[id]=S.fat[id];if(S.fm&&S.fm[id]!=null)o.fm[id]=S.fm[id];}return o;};
 rows.push(snap());for(let g=0;g<+GAMES;g++){const r=await h.run({command:'advanceExactGames',args:{n:1}});if(!r.ok){console.log('stop',JSON.stringify(r.error));break;}rows.push(snap());}
 fs.writeFileSync(OUT,JSON.stringify({save:path.basename(SAVE),my,B:{G:B.G,PA:B.PA,H:B.H},rows}));console.log('done',rows.length);process.exit(0);
})().catch(e=>{console.log('ERR',e&&e.stack||e);process.exit(1)});
