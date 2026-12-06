const path=require('path'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save); const N=H._N();
 console.log('lkFind', H.ev('lkFind')(N,'松坂','西武')); const L=Object.values(N.L.players).filter(p=>/松坂/.test(p.n)).map(p=>[p.id,p.n,p.team,H.ev('shortName')(p),H.ev('nameOf')(N,p.id)]); console.log(JSON.stringify(L));
 console.log(JSON.stringify(H.ev('awSplit')('松坂（西武）')));
 process.exit(0)})();
