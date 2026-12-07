// ---- C2：球跡タブの配球の段（元：試合采配「球跡タブ：大きなコース図と配球」の包み。文字の段のほかは同じ。元の包みを写したもの）----
if (typeof lv4TrkTab === 'function') {
  const _ci4trk = lv4TrkTab;
  // 2026-12-07 06:24 U-2 の見なおし 指摘1：打席のあいだ（前の打席の球を図に出すとき）、図の内外・色が今の打者の向きで、前の打者への球と食いちがっていた（前からある。CI4 の行が正しくなって同じ欄で見えるようになった）。
  //   見るだけのとき：図の内外・色を、点を打った球の打者（前の打者）にそろえる。配球サインを選ぶとき（図をタップしてサイン）：サインは今の打者への球なので向きは変えず、図の下に「点＝前の打者／色・内外＝今の打者」と書く。
  // 2026-12-07 07:20 U-2 の見なおし2回目 指摘②：打席のあいだ、「前の打席」の見出しの下に、いまの投手・捕手・球数・カウントの行が出ていた（前の打席の球のカウントに見えた）。
  //   CI4 の段が前の打席を出すときは、その行を見出しの前に「いま　」を付けて出す（行の中身は同じ）。指摘①：図の下の「点＝…／色・内外＝…」を、いちばん弱い灰色から注意の色にした。
  //   切りかえ：window.__CI4ZONE_OFF（真なら前と同じ図）。lv4ZoneStats は渡した入れ物に __zs を書くので、V に書かないよう前の打者の入れ物はここで作る。
  const CI4_ZE = new WeakMap(), ci4ZoneE = L => { let o = CI4_ZE.get(L); if (!o || o.bid !== L.bid) { o = { bid: L.bid, pid: L.pid }; CI4_ZE.set(L, o); } return o; };
  lv4TrkTab = function (c, V, L, y, cw) {
    if ((typeof window !== 'undefined' && window.__DOT_OFF) || CI4_OFF()) return _ci4trk.apply(this, arguments);
    try {
      const e = V.cur, seq = V.seq && V.pi ? V.seq.slice(0, V.pi) : V.last && V.last.seq ? V.last.seq : [], bt = e ? V.ctx.P(e.bid) : V.last ? V.ctx.P(V.last.bid) : null, inLeft0 = !bt || leadSide(bt,V.ctx.P((e||V.last||{}).pid)||{})!=='L', last = seq[seq.length - 1];
      const myPit = !!(e && e.side === 'pit' && !V.auto.pit && !V.done), sign = myPit ? V.cmd.sign : null, y0 = y, G = { zw: 123, zh: 141, r: 24, zx: 8 + 24 + 4, zy: 34 + 20 + 24 };
      const zOn = !(typeof window !== 'undefined' && window.__CI4ZONE_OFF), zLast = zOn && !(V.seq && V.pi) && V.last && V.last.seq && V.last.seq.length ? V.last : null, zFlip = !!(zLast && !myPit), zbt = zFlip ? V.ctx.P(zLast.bid) : null,
        inLeft = zFlip ? (!zbt || leadSide(zbt, V.ctx.P(zLast.pid) || {}) !== 'L') : inLeft0, zE = zFlip ? ci4ZoneE(zLast) : (e || V.lastE), zNote = zLast && myPit && e && zLast.bid !== e.bid ? zLast : null;
      const own=(!e || e.side==='pit') && (V.seq && V.pi ? e && e.side==='pit' : V.last && !V.last.mine);
      const d=e && e.side==='pit'?V.leadCall:null, shown=d || (own && last && last.call ? {initial:last.call,agreed:last.agreed,reason:last.reason,rejects:last.rejects,source:last.source,style:last.style,stage:last.stage,refusal:last.refusal}:null);
      const detail=V.N && V.N.gopt && V.N.gopt.leadDetail===2;
      const ci4Last=!d&&!(V.seq&&V.pi)&&V.last&&V.last.seq?V.last:null, ci4B=ci4Last?V.ctx.P(ci4Last.bid):bt, ci4Hand=ci4B?leadSide(ci4B,V.ctx.P((ci4Last||e||V.last||{}).pid)||{}):'R', ci4L=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand):null;
      const key = `${(e || V.lastE || {}).bid || ''}|${seq.length}|${last ? `${last.t}${last.k}${last.u}${last.v}${last.bx}${last.hang ? 'h' : ''}` : ''}|${inLeft ? 1 : 0}|${myPit ? 1 : 0}|${sign}|${shown?shown.initial.t+shown.initial.z+shown.agreed.t+shown.agreed.z+shown.reason+shown.style+shown.stage+shown.refusal:''}|${detail}|${ci4L?JSON.stringify(ci4L.rows)+ci4L.why.length:''}|${ci4Last&&ci4L?ci4Last.bid:''}|${zFlip?'z'+zLast.bid:''}|${zNote?'n'+zNote.bid:''}`;
      y = dotPanel(c, V, 'trk', key, cw, y, K => {
        const P = DOT_PAL, W = K.W, zw = 123, zh = 141, r = 24, bx = 8, bw = zw + r * 2 + 8, zx = bx + r + 4, zy = 34 + 20 + r, listX = bx + bw + 8, listW = W - listX - 10, rowH = 40;
        if (!K.dry) K.win(0, 0, W, K.H, '投球コース', myPit ? (sign != null ? 'サイン中（タップで解除）' : '図をタップで配球サイン') : seq.length ? `${seq.length}球` : '', myPit ? NU.gold : null);
        K.text('高め', zx + zw / 2, 34, P.t2, { align: 'center' }); K.text(`◀${inLeft ? '内' : '外'}`, bx + 2, 34, P.t3); K.text(`${inLeft ? '外' : '内'}▶`, bx + bw - 2, 34, P.t3, { align: 'right' });
        dotZone(K, V, zE, zx, zy, zw, zh, r, { nums: true, fade: seq.length ? 0.6 : 1 });
        K.text('低め', zx + zw / 2, zy + zh + r + 4, P.t2, { align: 'center' });
        let ly = zy + zh + r + 26; K.text('赤＝得意', bx + 4, ly, '#e86060'); K.text('青緑＝苦手', bx + bw - 2, ly, '#3fb7b7', { align: 'right' }); ly += 20;
        K.ring(bx + 8, ly + 8, '#aab6d6', 2); K.line(bx + 12, ly + 8, bx + 30, ly + 8, '#aab6d6', 2, 2); K.text('直球ならここ→実際', bx + 36, ly, P.t3, { size: 16 }); ly += 22;
        if (zNote) { K.text(K.fit('点＝' + lvName(V, zNote.bid) + 'への球', bw - 4), bx + 4, ly, P.warn, { size: 16 }); ly += 20; K.text(K.fit('色・内外＝' + lvName(V, e.bid) + 'から', bw - 4), bx + 4, ly, P.warn, { size: 16 }); ly += 22; }
        if (sign != null) { const s = sign; let rx, ry, rw, rh; if (s < 9) { rx = zx + (s % 3) * zw / 3; ry = zy + Math.floor(s / 3) * zh / 3; rw = zw / 3; rh = zh / 3; } else if (s === 9) { rx = zx; ry = zy - r; rw = zw; rh = r; } else if (s === 10) { rx = zx; ry = zy + zh; rw = zw; rh = r; } else if (s === 11) { rx = zx - r; ry = zy; rw = r; rh = zh; } else { rx = zx + zw; ry = zy; rw = r; rh = zh; }
          for (let k = 0; k < 3; k++) K.box(Math.round(rx) + k, Math.round(ry) + k, Math.round(rw) - k * 2, Math.round(rh) - k * 2, NU.gold); }
        if(shown) {
          for(const [target,size,ink,dash] of [[shown.initial,12,'#f5c956',true],[shown.agreed,6,'#a5eeee',false]]){
            const uv=LEAD_ZONES[target.z],x=Math.round(zx+uv[0]*zw),cy=Math.round(zy+uv[1]*zh);
            if(dash){for(const dir of [-1,1]){K.line(x+dir*size,cy,x+dir*(size-4),cy,ink,2);K.line(x,cy+dir*size,x,cy+dir*(size-4),ink,2);}}
            else {K.line(x-size,cy,x+size,cy,ink,2);K.line(x,cy-size,x,cy+size,ink,2);}
          }
        }
        dotPitches(K, seq, zx, zy, zw, zh, r, { allArrows: true });
        // 配球（2行：球種・球速・結果／変化量）
        let ry = 34; K.text(seq.length ? '配球' : '配球（まだ）', listX, ry, P.warn); ry += 22;
        seq.forEach((q, i) => { const col = dotPitchCol(q), tcol = LV6_COL[q.t] || P.t2, lastP = i === seq.length - 1;
          K.ball(listX + 7, ry + 8, col, 7); K.text(String(i + 1), listX + 8, ry + 2, '#0a1020', { size: 12, align: 'center' });
          const res = q.ibb ? '敬遠' : (LV5_K2 && LV5_K2[q.k]) || DOT_K[q.k] || '', rw = K.tw(res) + 4;
          K.text(K.fit(`${LV6_AB[q.t] || PT_N[q.t] || q.t} ${q.vel}`, listW - 20 - rw), listX + 18, ry, lastP ? P.ink : P.t2); K.text(res, listX + listW, ry, lastP ? col : P.t3, { align: 'right' });
          K.rect(listX + 18, ry + 21, 3, 13, tcol); K.text(K.fit(lv6BrkT(q, false), listW - 26), listX + 25, ry + 19, tcol); ry += rowH; });
        if(e?.side==='bat'&&V.duelAim){const a=V.duelAim;ly=Math.max(ly,ry)+8;
          K.text(K.fit('自分の狙い　'+PT_N[a.t]+'・'+DUEL_GROUP[a.band],W-22),10,ly,P.warn);ly+=22;}
        if(shown&&d?.pitcherTop){ly=Math.max(ly,ry)+8;K.text(K.fit((ci4L?'投手の第1希望　':'投手の候補　')+PT_N[d.pitcherTop.t]+'・'+lvCourse(d.pitcherTop.z,bt?leadSide(bt,V.ctx.P(e.pid)):'R'),W-22),10,ly,P.t2);ly+=22;}
        if(shown){let y2=Math.max(ly,ry)+8;const NOHEAD='。、，．・：；！？）」』】〉》ー…',wrapT=(t,w)=>{const out=[];let cur='';for(const ch of Array.from(String(t))){if(cur&&K.tw(cur+ch)>w){if(NOHEAD.includes(ch)&&cur.length>1){const a=Array.from(cur),last=a.pop();out.push(a.join(''));cur=last+ch;}else{out.push(cur);cur=ch;}}else cur+=ch;}if(cur)out.push(cur);return out;};const line=(t,col)=>{for(const part of wrapT(t,W-22)){K.text(part,10,y2,col||P.ink);y2+=21;}};const lineKV=(a,b,col)=>{if(K.tw(a+'　'+b)<=W-22)line(a+'　'+b,col);else{line(a,col);line('　'+b,col);}};const ci4Ref=ci4L?(ci4L.refusal||shown.refusal||null):null;
          const hand=bt?leadSide(bt,V.ctx.P((e||V.last||{}).pid)||{}):'R';
          const who=e||V.lastE||{},fielding=who.F,batRow=pre=>{if(who.pid&&fielding){const catcher=leadCatcher(V.ctx,fielding);line(pre+lvName(V,who.pid)+' × '+(catcher?lvName(V,catcher):'捕手')+'　'+num(fielding.pc)+'球　'+num(V.cnt?.b)+'－'+num(V.cnt?.s),P.t2);}},nowFirst=!!(ci4L&&ci4Last);
          if(nowFirst)batRow('いま　');
          if(ci4L){if(ci4Last)line('前の打席：'+lvName(V,ci4Last.bid)+'への最後の球',P.t2);lineKV((d?'次球の':'直近の')+ci4L.rows[0].label,ci4L.rows[0].v,P.warn);for(const r of ci4L.rows.slice(1)){lineKV(r.label,r.v,r.k==='actual'?P.ink:null);if(r.k==='alt'&&ci4Ref&&LEAD_REJECT[ci4Ref])lineKV('首振りの理由',LEAD_REJECT[ci4Ref],P.t2);}}
          else{line((d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);
          line('合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回');}
          if(!nowFirst)batRow('');
          if(LEAD_STYLES[shown.style])line(LEAD_STYLES[shown.style][0]+'型　'+LEAD_STYLE_MSG[shown.style]+' ／ 打者の第'+num(shown.stage,1)+'打席',P.t2);
          if(ci4L&&ci4L.hasAudit){const ref='';if(!ci4L.why.length)line('判断根拠の記録なし'+ref,P.t2);else ci4L.why.forEach((r,i)=>line((r.phase==='agreement'?'合意：':'要求：')+r.text+(i===ci4L.why.length-1?ref:''),P.t2));}
          else {const why=shown.audit?shown.audit.reason||[]:null,ref=!ci4L&&shown.refusal?'　首振り　'+LEAD_REJECT[shown.refusal]:'';if(!why)line((LEAD_REASON[shown.reason]||'配球判断')+ref,P.t2);else if(!why.length)line('判断根拠の記録なし'+ref,P.t2);else why.forEach((r,i)=>line((why.length>1?(r.phase==='agreement'?'合意：':'要求：'):'')+r.text+(i===why.length-1?ref:''),P.t2));}
          if(detail && d){for(const a of d.candidates.slice(0,3))line('候補　'+PT_N[a.t]+'・'+lvCourse(a.z,hand)+(d.debug?'　推定 '+d.debug.candidates[d.candidates.indexOf(a)].toFixed(3):''),P.t2);
            const obs=d.candidates[0];
            if(obs){line('先頭候補の推定打率 '+obs.avg.toFixed(3)+'　有効打数 '+obs.ab.toFixed(1),P.t2);
              line('接触率 '+leadPercent(obs.contact,1)+'　当日観測の信頼度 '+leadPercent(obs.confidence,1),P.t2);
              line('球種の捕球 '+obs.caught+'球　制球推定 '+(obs.command>.12?'安定':obs.command<-.12?'ばらつき':'様子見'),P.t2);}
            line('直近の観測 '+d.observed+'球　破線は最初のサイン／実線は合意',P.t2);}
          if(d && d.debug){line('モデル '+LEAD_VERSION+' ／ 判断seed '+d.debug.seed,P.t2);
            line('ボール基準 '+d.debug.rates.ball.toFixed(3)+' ／ ストライク基準 '+d.debug.rates.strike.toFixed(3),P.t2);}
          ly=y2;
        }
        K.rect(0, Math.max(ly, ry) + 4, 1, 1, P.bg);
      });
      if (myPit) { // 配球サインのタップ（図の位置＝パネルの左上(6, y0)＋図の位置）
        const zx = 6 + G.zx, zy = y0 + G.zy, zw = G.zw, zh = G.zh, r = G.r, set = z => { V.cmd.sign = V.cmd.sign === z ? null : z; try { if (V.sw) lvReroll(V); } catch (er) { } }, o = { always: true, nofx: true };
        V.__ztrk = { zx, zy: zy + num(PT.oy), zw, zh, r };
        for (let z = 0; z < 9; z++) ptHit(zx + (z % 3) * zw / 3, zy + Math.floor(z / 3) * zh / 3, zw / 3, zh / 3, () => { tt.sfx('cursor'); set(z); }, o);
        ptHit(zx, zy - r, zw, r, () => { tt.sfx('cursor'); set(9); }, o); ptHit(zx, zy + zh, zw, r, () => { tt.sfx('cursor'); set(10); }, o);
        ptHit(zx - r, zy, r, zh, () => { tt.sfx('cursor'); set(11); }, o); ptHit(zx + zw, zy, r, zh, () => { tt.sfx('cursor'); set(12); }, o);
      } else V.__ztrk = null;
      y = lv6BrkPanel(c, V, L, y, cw);
      return lv4LastResult(c, V, L, y, cw, 0);
    } catch (er) { console.error('[ci4] trk', er); return _ci4trk.apply(this, arguments); }
  };
}
