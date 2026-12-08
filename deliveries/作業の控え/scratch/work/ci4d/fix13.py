# CI4 第1段.3：mods_d4/tm_O53_99_zzci4a.js を直す（計画 CI4_S1_3_PLAN.md の §1）。各置きかえは1か所だけであることを確かめる。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    n = s.count(a)
    if n != 1: print('COUNT', n, a[:80]); sys.exit(1)
    s = s.replace(a, b)
# 1. ci4LeadRows：引数 ext（投球の前の配球サイン・ウエスト）
rep("function ci4LeadRows(d, t, q, side) {\n  const S = { C: '捕手', P: '投手', M: '手動・作戦' }, rows = [];",
    "// CI4 第1段.3（U-2 の見なおし4回目 指摘1）：ext＝投球の前の作戦（{ sign: 配球サインのコース, pitchout }）。1035 の finalCommit は配球サイン・ウエストのある球を forced（手動・作戦）に数える。\n"
    "//   配球サインのとき 1035 はそのコースの候補だけから第1候補を選ぶ（finalEligible・leadOptions）。最初のサインが指定コースに入っていれば出し手は「捕手」のまま残る（finalNegotiate）。だから出し手だけでなく ext でも手動・作戦と分ける。\n"
    "const CI4_REQ_SIGN = '捕手の要求（指定したコースの中で選んだ球）', CI4_REQ_MAN = '捕手の要求（作戦・手動の指示のあとの記録）';\n"
    "function ci4LeadRows(d, t, q, side, ext) {\n  const S = { C: '捕手', P: '投手', M: '手動・作戦' }, rows = [];")
rep("    rows.push({ k: 'req', label: '捕手の要求（捕手リードAIの第1候補）', v: x && x.req ? ci4Pz(x.req, side) : '未記録' });\n    rows.push({ k: 'first', label: `最初のサイン（${S[d.source] || '未記録'}）`, v: ci4Pz(ini, side) });",
    "    const zs = !!(ext && ext.sign != null), man = d.source === 'M' || zs || !!(ext && ext.pitchout), pa = (x && x.pitcher) || top;\n"
    "    rows.push({ k: 'req', label: zs ? CI4_REQ_SIGN : man ? CI4_REQ_MAN : '捕手の要求（捕手リードAIの第1候補）', v: x && x.req ? ci4Pz(x.req, side) : '未記録' });\n"
    "    rows.push({ k: 'first', label: `最初のサイン（${S[d.source] || '未記録'}）`, v: ci4Pz(ini, side) });")
rep("    rows.push({ k: 'alt', label: '投手の代案', v: d.source === 'P' ? '—（最初のサインが投手）' : rj > 0 && top ? ci4Pz(top, side) : 'なし' });",
    "    // CI4 第1段.3（指摘2）：1035 の理由の文は投手の案（監査の pitcher）を「投手の代案」と呼ぶ。最初のサインが投手で首振りがあるときも投手の案を出し、最初のサインと同じ球ならそう書く\n"
    "    rows.push({ k: 'alt', label: '投手の代案', v: d.source === 'P' ? (rj > 0 && pa ? ci4Pz(pa, side) + (ini && ci4Eq(pa, ini) ? '（最初のサインと同じ）' : '') : '—（最初のサインが投手）') : rj > 0 && top ? ci4Pz(top, side) : 'なし' });")
rep("    return { rows, why, hasAudit: !!d.audit, refusal: d.refusal || null, manual: d.source === 'M', src: d.source || null };",
    "    return { rows, why, hasAudit: !!d.audit, refusal: d.refusal || null, manual: man, sign: zs, src: d.source || null };")
rep("    rows.push({ k: 'req', label: '捕手の要求（捕手リードAIの第1候補）', v: t.exception === 'MANUAL' ? '—（申告敬遠・手動）' : ci4Pz(t.req, side) });\n    const src = t.lead || t.source;",
    "    const src = t.lead || t.source, man = !!t.forced || src === 'M';\n"
    "    rows.push({ k: 'req', label: man && t.exception !== 'MANUAL' ? CI4_REQ_MAN : '捕手の要求（捕手リードAIの第1候補）', v: t.exception === 'MANUAL' ? '—（申告敬遠・手動）' : ci4Pz(t.req, side) });")
rep("    rows.push({ k: 'alt', label: '投手の代案', v: src === 'P' ? '—（最初のサインが投手）' : rj > 0 && t.prop ? ci4Pz(t.prop, side) : 'なし' });",
    "    rows.push({ k: 'alt', label: '投手の代案', v: src === 'P' ? (rj > 0 && t.prop ? ci4Pz(t.prop, side) + (first && ci4Eq(t.prop, first) ? '（最初のサインと同じ）' : '') : '—（最初のサインが投手）') : rj > 0 && t.prop ? ci4Pz(t.prop, side) : 'なし' });")
rep("    return { rows, why, hasAudit: true, refusal: t.why || null, manual: !!t.forced || src === 'M', src: src || null };",
    "    return { rows, why, hasAudit: true, refusal: t.why || null, manual: man, sign: false, src: src || null };")
# 2. 球跡タブ：ext を渡す
rep("ci4L=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand):null;",
    "ci4L=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand, d&&myPit?{sign,pitchout:!!(V.sent&&V.sent.pitchout)}:null):null;")
# 3. 作戦・手動の注の行
rep("if(ci4L.manual){line('作戦・手動で決めた球（捕手リードAIの判断ではない）',P.warn);",
    "if(ci4L.manual){/* CI4 第1段.3 指摘1 */line(ci4L.sign?'作戦・手動の球：コースは手動の指定。要求の球種は、捕手リードAIがそのコースの中から選んだ':'作戦・手動の指示がある球（捕手リードAIだけの判断ではない）',P.warn);")
# 4. 単位
rep("v2 = hasV && K.tw(full) > room ? `${q.vel}km` : ''", "v2 = hasV && K.tw(full) > room ? `${q.vel}km/h` : ''")
# 5. wrapT：最後の行が2字以下にならないようにする
rep("else cur+=ch;}if(cur)out.push(cur);return out;};",
    "else cur+=ch;}if(cur)out.push(cur);/* CI4 第1段.3（指摘7）：最後の行が2字以下になるときは、前の行の終わりの字（8字まで）を移して3字以上にする。区切りの字のあと→ひらがなと漢字・カタカナの境・開きかっこの前→いちばん少なく移す、の順。行頭に来てはいけない字は行頭にしない。幅を超えない */"
    "if(out.length>1){const la=Array.from(out[out.length-1]);if(la.length<=2){const pa=Array.from(out[out.length-2]),HI2=c=>c>='\\u3041'&&c<='\\u309f',KK2=c=>!!c&&c!=='ー'&&((c>='\\u4e00'&&c<='\\u9fff')||(c>='\\u3400'&&c<='\\u4dbf')||c==='々'||(c>='\\u30a1'&&c<='\\u30fa')),OPN2='「『（【〈《';let b1=-1,b2=-1,b3=-1;"
    "for(let j=1;j<=Math.min(8,pa.length-1);j++){const nl=pa.slice(pa.length-j).concat(la),pv=pa[pa.length-j-1];if(nl.length<3||NOHEAD.includes(nl[0])||K.tw(nl.join(''),sz)>w)continue;if(b3<0)b3=j;if(b1<0&&BRK.includes(pv))b1=j;if(b2<0&&((HI2(pv)&&KK2(nl[0]))||OPN2.includes(nl[0])))b2=j;}"
    "const k=b1>0?b1:b2>0?b2:b3;if(k>0){out[out.length-2]=pa.slice(0,pa.length-k).join('');out[out.length-1]=pa.slice(pa.length-k).concat(la).join('');}}}return out;};")
open(p, 'w', encoding='utf-8').write(s); print('OK')
