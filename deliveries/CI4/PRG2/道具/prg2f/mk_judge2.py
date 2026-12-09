# prg1_judge.py から prg2_judge2.py を作る（置きかえは各1回だけ。当たらなければ止まる）
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit(f'置きかえの数が {c}（{n} のはず）：{a[:80]}')
    s = s.replace(a, b)

# ---- 頭書き ----
rep("# CI4 PRG2 PRG-1 の判定の台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §4・§6 P1〜P16・U、§10 D11・D13・D15・D16）。PRG-0 の prg2_judge.py を写し、PRG-1 の基準を足した。\n"
    "# 基準は計画 §6 をそのまま写す。基準を試験のあとで変えない。PRG-1 の正式の試験の前に commit する。書いた時刻はファイルの保存の時刻（git の commit）を見ること。\n"
    "#  python3 -I prg1_judge.py <出力のフォルダ $H>            → 各試験の PASS／FAIL／UNVERIFIED／PARTIAL と理由。<H>/prg1_judge.json に書く。\n"
    "#  python3 -I prg1_judge.py --sample <出力のフォルダ $H>   → P8",
    "# CI4 PRG2 PRG-2 の判定の台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §4・§6 P1〜P16・U、§10 D22・D23・D24）。PRG-1 の 道具/prg1/prg1_judge.py を写し、PRG-2 の基準を足した。\n"
    "# 基準は計画 §6 をそのまま写す。基準を試験のあとで変えない。PRG-2 の正式の試験の前に commit する。書いた時刻はファイルの保存の時刻（git の commit）を見ること。\n"
    "#  python3 -I prg2_judge2.py <出力のフォルダ $H>            → 各試験の PASS／FAIL／UNVERIFIED／PARTIAL と理由。<H>/prg2_judge2.json に書く。\n"
    "#  python3 -I prg2_judge2.py --sample <出力のフォルダ $H>   → P8")
rep("# 入力（<H> の中。列の台本 道具/prg1/prg1_lane_*.sh が書く）", "# 入力（<H> の中。列の台本 道具/prg2c/prg2_lane_*.sh が書く）")
rep("#  p16_ledger.tsv・p14_regcmp.json）。シーズンの物は prg1_season.js の出力（PRG-0 の数＋nw・ia・fired・dictChk・e1）。\n",
    "#  p16_ledger.tsv・p14_regcmp.json）。シーズンの物は prg2_season.js の出力（PRG-1 の数＋nw.nS・nO・sRuleBad・sMainBad、E1 の style0、gz の行の末尾の style[0]）。\n"
    "# PRG-2 の変え（計画 §10 D24 に書いた。どれも PRG-2 の正式の試験の前。PRG-1 の基準からは厳しくする向きと、版の名前だけ）：\n"
    "#  ・版は O57zh4・headless172、土台は PRG-1 の O57zh3b（P1・P2・P12 の比べる相手）。モジュールの差は zzci4a（CI4_PRE の写しに style）・zzci4r だけ。モジュールは 道具/prg2c/tm_O53_99_zzci4r.js。\n"
    "#  ・新しい文面＝PRG-1 の 辞書/新 と PRG-2 の 辞書/新2 の門を通った物。PRG-2 の新しい文面＝辞書/新2 だけ。門に落ちた物は 結果/prg2_build/門に落ちた文面.tsv。\n"
    "#  ・P3：新しい文面の禁止の語などを 新・新2 の両方で数える。S. の意味（新2）は requires に cStyle=k がちょうど1つ、anchor がすべて型 k の規則（HTML の FINAL_RULES の3つ目）、\n"
    "#        cStyle= は S. の意味の requires のほかで使わない（文面の requires・ほかの家族）、を門と別にこの台本で数える（ちがい 0）。\n"
    "#  ・P4：単体に S1（原子 cStyle）・S2（型の家族は主の型だけ）を足して必須にする。残りの CI（258 熟練度・262・263 は無効・264〜271 の一部）は PARTIAL の一覧に書く。\n"
    "#  ・P5：新しい文面の確かめに sRuleBad（記録の規則の型が cStyle とちがう）・sMainBad（記録の行の主の型がちがう）を足し、0 が決まり。8 シーズンで S. の文を選んだ理由 > 0、\n"
    "#        新2 に O. の意味があれば O. の文を選んだ理由 > 0。\n"
    "#  ・P7：登録数 2,000 以上。発火確認済み（試合＋場面 95%・試合だけ 90%）を、新しい文面の全部（新＋新2）と PRG-2 の新しい文面（新2）の両方に当てる（両方で満たして PASS）。\n"
    "#  ・P8：見本は PRG-2 の新しい文面（新2）を選んだ文から取る。見本に記録の行の主の型（style0）を付け、意味の表に anchor の規則の既存の文面を並べる。基準は同じ。\n"
    "#  ・P9：ブラウザの P9-live-style（生中継の S. の文の行が主の型と合う）を必須にする。\n")

# ---- 定数 ----
rep("HTML_NEW = os.path.join(SCR, 'out', 'dot-npb.O57zh3b.html')", "HTML_NEW = os.path.join(SCR, 'out', 'dot-npb.O57zh4.html')\nNAME = 'O57zh4'")
rep("BASE = 'O57zh2a'", "BASE = 'O57zh3b'\nNEWDIRS = ('新', '新2')   # 新しい文面（PRG-1・PRG-2）\nNEW2 = '新2'             # PRG-2 の新しい文面\nTARGET = 2000\nBUILD_DIR = os.path.join(P2DIR, '結果', 'prg2_build')")

# ---- 見本（P8） ----
rep("    for p in sorted(glob.glob(os.path.join(DIC, '新', '文面_*.tsv'))):\n        for r in tsv(p): newV[r['variantId']] = r\n    items = []",
    "    for p in sorted(glob.glob(os.path.join(DIC, NEW2, '文面_*.tsv'))):\n        for r in tsv(p): newV[r['variantId']] = r\n    items = []")
rep("'cand': y[8], 'isNew': y[1] in newV, 'requires': (newV.get(y[1]) or {}).get('requires', '')})",
    "'cand': y[8], 'isNew': y[1] in newV, 'requires': (newV.get(y[1]) or {}).get('requires', ''), 'style0': x[12] if len(x) > 12 else None})")
rep("    if not items: print('PRG1_SAMPLE 入力が無い'); sys.exit(2)", "    if not items: print('PRG2_SAMPLE 入力が無い'); sys.exit(2)")
rep("        f.write(f'# P8 の審査の見本（PRG-1。", "        f.write(f'# P8 の審査の見本（PRG-2。")
rep("・投手 {it['pitcher']}・forced {it['forced']}・exception {it['exception']}\\n\"",
    "・投手 {it['pitcher']}・forced {it['forced']}・exception {it['exception']}・捕手の主の型 {it['style0']}\\n\"")
rep("    for p in sorted(glob.glob(os.path.join(DIC, '新', '意味_*.tsv'))):\n        for r in tsv(p): nm[r['meaningId']] = r\n    with open(os.path.join(D, 'p8_dict_new.md'), 'w', encoding='utf-8') as f:\n        f.write('# PRG-1 の新しい文面",
    "    for p in sorted(glob.glob(os.path.join(DIC, NEW2, '意味_*.tsv'))):\n        for r in tsv(p): nm[r['meaningId']] = r\n    with open(os.path.join(D, 'p8_dict_new.md'), 'w', encoding='utf-8') as f:\n        f.write('# PRG-2 の新しい文面")
rep("            for r in ex.get(m, []): f.write(f\"- 既存 {r['variantId']}：{r['text']}\\n\")\n",
    "            for r in ex.get(m, []): f.write(f\"- 既存 {r['variantId']}：{r['text']}\\n\")\n"
    "            if m in nm:   # PRG-2：新しい意味は anchor の規則の既存の文面も並べる（S. の文が規則の理由と同じ判断を言っているかを見るため）\n"
    "                for a in [t.strip() for t in nm[m]['anchor'].split(',') if t.strip()]:\n"
    "                    for r in ex.get('R.' + a, []): f.write(f\"- anchor {a} の既存 {r['variantId']}：{r['text']}\\n\")\n")
rep("    print('PRG1_SAMPLE', len(picked)", "    print('PRG2_SAMPLE', len(picked)")

# ---- P1 ----
rep("    if b.get('name') != 'O57zh3b': bad.append(f'版が O57zh3b でない：{b.get(\"name\")}')", "    if b.get('name') != NAME: bad.append(f'版が {NAME} でない：{b.get(\"name\")}')")
rep("'exit 0・refused／WARNING 0・凍結区間の sha256 が土台 O57zh2a と同じ", "f'exit 0・refused／WARNING 0・凍結区間の sha256 が土台 {BASE} と同じ")

# ---- P3 ----
rep("    newBan = newDbl = newMind = newRows = 0; banEx = []\n    for p in sorted(glob.glob(os.path.join(DIC, '新', '文面_*.tsv'))):",
    "    newBan = newDbl = newMind = newRows = 0; banEx = []\n    for p in sorted(q for dn in NEWDIRS for q in glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):")
rep("    rp = os.path.join(P2DIR, '結果', 'prg1_build', '門に落ちた文面.tsv'); rej = []", "    rp = os.path.join(BUILD_DIR, '門に落ちた文面.tsv'); rej = []")
rep("    if (bj.get('added') or {}).get('variants', 0) + sum(1 for r in rej if '/' in r[0]) != newRows: bad.append(f'辞書/新 の文面の行",
    "    # PRG-2（D24）：S. の意味の形を門と別に数える（cStyle=k がちょうど1つ・anchor がすべて型 k の規則・cStyle= はほかで使わない）\n"
    "    sBad = []; ruleStyle = {}\n"
    "    try:\n"
    "        hx = open(HTML_NEW, encoding='utf-8').read(); fr = hx[hx.index('FINAL_RULES'):]\n"
    "        fr = fr[:fr.index(';')] if ';' in fr else fr\n"
    "        for mm in re.finditer(r'\\[\"([A-Za-z0-9_]+)\",-?[0-9.]+,(-?\\d+),\"(?:request|agreement)\"', fr): ruleStyle[mm.group(1)] = int(mm.group(2))\n"
    "    except Exception as e: sBad.append('HTML の FINAL_RULES が読めない：' + str(e)[:80])\n"
    "    if ruleStyle and len(ruleStyle) != 415: sBad.append(f'FINAL_RULES の規則が 415 でない：{len(ruleStyle)}')\n"
    "    gateRej = set()\n"
    "    if os.path.exists(rp):\n"
    "        with open(rp, encoding='utf-8') as f: gateRej = {ln.split('\\t')[0] for i, ln in enumerate(f) if i > 0 and ln.strip()}\n"
    "    nS = 0\n"
    "    for dn in NEWDIRS:\n"
    "        for p in sorted(glob.glob(os.path.join(DIC, dn, '意味_*.tsv'))):\n"
    "            for r in tsv(p):\n"
    "                if r['meaningId'] in gateRej: continue\n"
    "                req = [t.strip() for t in (r.get('requires') or '').split(',') if t.strip()]; cs = [t for t in req if t.startswith('cStyle=')]\n"
    "                anc = [t.strip() for t in (r.get('anchor') or '').split(',') if t.strip()]\n"
    "                if r['meaningId'].startswith('S.'):\n"
    "                    nS += 1\n"
    "                    if dn != NEW2: sBad.append(f'{r[\"meaningId\"]}：S. が 新2 の外')\n"
    "                    if len(cs) != 1 or not re.fullmatch(r'cStyle=(\\d|1[0-3])', cs[0]): sBad.append(f'{r[\"meaningId\"]}：cStyle {cs}'); continue\n"
    "                    k = int(cs[0][7:]); wrong = [a for a in anc if ruleStyle.get(a) != k]\n"
    "                    if not anc or wrong: sBad.append(f'{r[\"meaningId\"]}：型 {k} でない anchor {wrong or \"なし\"}')\n"
    "                elif cs: sBad.append(f'{r[\"meaningId\"]}：S. でない意味に cStyle')\n"
    "        for p in sorted(glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):\n"
    "            for r in tsv(p):\n"
    "                if r['variantId'] not in gateRej and 'cStyle=' in (r.get('requires') or ''): sBad.append(f'{r[\"variantId\"]}：文面の requires に cStyle')\n"
    "    if sBad: bad.append(f'S. の意味の形 {len(sBad)}：' + '・'.join(sBad[:6]))\n"
    "    if (bj.get('added') or {}).get('variants', 0) + sum(1 for r in rej if '/' in r[0]) != newRows: bad.append(f'辞書/新・新2 の文面の行")
rep("'migrationRows': mig, 'existingRows': exv, 'newRows': newRows,", "'migrationRows': mig, 'existingRows': exv, 'newRows': newRows, 'sMeanings': nS, 'sShapeBad': sBad[:20], 'rulesParsed': len(ruleStyle),")
rep("・新しい文面の禁止の語・型・助詞の重ね・内心の断定 0・§4 の数を出した'", "・新しい文面の禁止の語・型・助詞の重ね・内心の断定 0・S. の意味の形（cStyle・anchor の型）のちがい 0・§4 の数を出した'")

# ---- P4 ----
rep("'F7_forced_actor_by_phase', 'F14_near_dup_avoided', 'U7_near_map']", "'F7_forced_actor_by_phase', 'F14_near_dup_avoided', 'U7_near_map', 'S1_cstyle_atom', 'S2_style_family_main_only']")
rep("           'CI-259〜261 の走者・アウト（A1 dpPossible・r3・loaded）',", "           'CI-256・257 の型（S1 cStyle・S2 主の型だけ。N1 の S. の意味の出る／出てはいけない）', 'CI-259〜261 の走者・アウト（A1 dpPossible・r3・loaded）',")
rep("    else: put('P4', 'PARTIAL', 'PRG-1 の場面（F1〜F14・F8b・A1・A2・N0〜N2・E1・U6・U7）は全部 PASS。§6.1 の残り（S.・O. の家族の意味が要る CI-256〜258・262・263・269〜271 など）は PRG-2 から'",
    "    else: put('P4', 'PARTIAL', 'PRG-2 の場面（F1〜F14・F8b・A1・A2・N0〜N2・E1・U6・U7・S1・S2）は全部 PASS。§6.1 の残り（CI-258 熟練度の比べ・262・263 は根拠が記録に無いので無効・269〜271 の条件つきの計画と矛盾・比べ）は PRG-3 以降'")

# ---- P5 ----
rep("        for k in ('reqBad', 'ruleBad', 'anchorBad', 'phaseBad', 'mReqBad', 'fbBad', 'onceBad', 'mutexBad', 'unknown', 'center'):\n            if nw.get(k): e.append(f'新しい文面 {k} {nw[k]}')",
    "        for k in ('reqBad', 'ruleBad', 'anchorBad', 'phaseBad', 'mReqBad', 'fbBad', 'onceBad', 'mutexBad', 'unknown', 'center', 'sRuleBad', 'sMainBad'):\n            if nw.get(k): e.append(f'新しい文面 {k} {nw[k]}')\n"
    "        for k in ('nS', 'nO', 'sRuleBad', 'sMainBad'):\n            if k not in nw: e.append(f'新しい文面の数 {k} が無い（道具が古い）')")
rep("        newSel += nw.get('n', 0)\n", "        newSel += nw.get('n', 0); selS += nw.get('nS', 0); selO += nw.get('nO', 0)\n")
rep("    bad, per, ais, newSel = [], {}, set(), 0\n", "    bad, per, ais, newSel = [], {}, set(), 0\n    selS = selO = 0\n    hasO = any(r['meaningId'].startswith('O.') for p in glob.glob(os.path.join(DIC, NEW2, '意味_*.tsv')) for r in tsv(p))\n")
rep("'new': {k: (a.get('nw') or {}).get(k) for k in ('n', 'nR', 'nM', 'keptInView', 'slotT', 'slotRow')}", "'new': {k: (a.get('nw') or {}).get(k) for k in ('n', 'nR', 'nM', 'nS', 'nO', 'sRuleBad', 'sMainBad', 'keptInView', 'slotT', 'slotRow')}")
rep("    if not newSel: bad.append('8 シーズンで新しい文面を選んだ理由が 0（PRG-1 の新しい文面が試合で確かめられていない）')\n",
    "    if not newSel: bad.append('8 シーズンで新しい文面を選んだ理由が 0（新しい文面が試合で確かめられていない）')\n"
    "    if not selS: bad.append('8 シーズンで S. の文を選んだ理由が 0（型の家族が試合で確かめられていない）')\n"
    "    if hasO and not selO: bad.append('8 シーズンで O. の文を選んだ理由が 0（状況の家族が試合で確かめられていない）')\n")
rep("・新しい文面の確かめ（requires・規則・anchor・段・forbids・1回・mutex・差し込み・中央）0（新しい文面を選んだ理由 {newSel}）",
    "・新しい文面の確かめ（requires・規則・anchor・段・forbids・1回・mutex・差し込み・中央・S. の規則の型・主の型）0（新しい文面を選んだ理由 {newSel}・うち S. {selS}・O. {selO}）")

# ---- P7 ----
rep("def reg_sets():\n    ex, nw, nwText, nwMean = set(), set(), {}, {}", "def reg_sets():\n    ex, nw, nwText, nwMean, nw2 = set(), set(), {}, {}, set()")
rep("    rp = os.path.join(P2DIR, '結果', 'prg1_build', '門に落ちた文面.tsv'); rj = set()", "    rp = os.path.join(BUILD_DIR, '門に落ちた文面.tsv'); rj = set()")
rep("    for p in sorted(glob.glob(os.path.join(DIC, '新', '文面_*.tsv'))):\n        with open(p, encoding='utf-8') as f:\n            head = f.readline().rstrip('\\n').split('\\t')\n            for ln in f:",
    "    for dn, p in sorted((dn, q) for dn in NEWDIRS for q in glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):\n        with open(p, encoding='utf-8') as f:\n            head = f.readline().rstrip('\\n').split('\\t')\n            for ln in f:")
rep("                nw.add(c['variantId']); nwText[c['variantId']] = c['text']; nwMean[c['variantId']] = c['meaningId']\n    return ex, nw, nwText, nwMean",
    "                nw.add(c['variantId']); nwText[c['variantId']] = c['text']; nwMean[c['variantId']] = c['meaningId']\n                if dn == NEW2: nw2.add(c['variantId'])\n    return ex, nw, nwText, nwMean, nw2")
rep("    REG_EX, REG_NEW, NEW_TEXT, NEW_MEAN = reg_sets()", "    REG_EX, REG_NEW, NEW_TEXT, NEW_MEAN, REG_NEW2 = reg_sets()")
rep("        gameRate = len(confNewGames) / len(REG_NEW) if REG_NEW else 0\n",
    "        gameRate = len(confNewGames) / len(REG_NEW) if REG_NEW else 0\n"
    "        # PRG-2（D24）：PRG-2 の新しい文面（新2）だけでも同じ線を当てる\n"
    "        c2g, f2o = confNewGames & REG_NEW2, fixtureOnly & REG_NEW2\n"
    "        rate2 = (len(c2g) + len(f2o)) / len(REG_NEW2) if REG_NEW2 else 0; gameRate2 = len(c2g) / len(REG_NEW2) if REG_NEW2 else 0\n"
    "        neither2 = sorted(REG_NEW2 - c2g - f2o)\n")
rep("        info = {'registered': {'existing': len(REG_EX), 'new': len(REG_NEW), 'total': regTotal, 'buildJson': bj.get('registered')},",
    "        info = {'registered': {'existing': len(REG_EX), 'new': len(REG_NEW), 'new_PRG2（新2）': len(REG_NEW2), 'total': regTotal, 'buildJson': bj.get('registered')},\n"
    "                'firedConfirmed_PRG2（新2）': {'realGames': len(c2g), 'fixtureOnly': len(f2o), 'neither': len(neither2), 'neitherList': neither2, 'rate（試合＋場面）': rate2, 'rate（試合だけ）': gameRate2, 'denominator': len(REG_NEW2)},")
rep("'firedMeanings_new': len({m for m in fm if not m.startswith('R.')}), 'byFamily（登録した新しい文面）': bj.get('byFamily')},",
    "'firedMeanings_new': len({m for m in fm if not m.startswith('R.')}), 'firedMeanings_S': len({m for m in fm if m.startswith('S.')}), 'firedMeanings_O': len({m for m in fm if m.startswith('O.')}),\n"
    "                                 'byFamily（登録した新しい文面）': bj.get('byFamily'), 'meaningsByFamily': bj.get('meaningsByFamily')},")
rep("'note': '1つの記録の理由に1つの文（理由を足さない・減らさない）ので、独立の根拠の数は 1035 の記録と同じ。新しい意味（C.・G.・F.）は記録の規則の代わりの文としてだけ出る'}",
    "'note': '1つの記録の理由に1つの文（理由を足さない・減らさない）ので、独立の根拠の数は 1035 の記録と同じ。新しい意味（C.・G.・F.・S.・O.）は記録の規則の代わりの文としてだけ出る'}")
rep("        if regTotal < 1500: bad.append(f'登録数 {regTotal} が 1,500 に届かない')\n",
    "        if regTotal < TARGET: bad.append(f'登録数 {regTotal} が {TARGET:,} に届かない')\n"
    "        if not REG_NEW2: bad.append('PRG-2 の新しい文面（新2）が 0')\n"
    "        if rate2 < 0.95: bad.append(f'PRG-2 の新しい文面の発火確認済み（試合＋場面）{rate2:.4f} が 95% に届かない')\n"
    "        if gameRate2 < 0.90: bad.append(f'PRG-2 の新しい文面の発火確認済み（試合だけ）{gameRate2:.4f} が 90% に届かない')\n")
rep("・どちらでもない {len(neither)}（{rate:.2%}）・意味 R",
    "・どちらでもない {len(neither)}（{rate:.2%}）・PRG-2 の新しい文面 {len(REG_NEW2)}：試合 {len(c2g)}・場面だけ {len(f2o)}（{rate2:.2%}）・意味 R")

# ---- P9 ----
rep("    for cid in ('P9-live-before-after', 'P9-live-after-tab', 'P9-redraw'):", "    for cid in ('P9-live-before-after', 'P9-live-after-tab', 'P9-redraw', 'P9-live-style'):")
rep("・ブラウザの生中継の投げる前＝投げたあと（全部の球）・再描画で同じ・単体 F9・F12'", "・ブラウザの生中継の投げる前＝投げたあと（全部の球）・再描画で同じ・生中継の S. の文が主の型と合う・単体 F9・F12'")

# ---- 出力 ----
rep("out = {'judge': 'prg1_judge.py', 'dir': D, 'results': R, 'summary': dict(cnt)}\njson.dump(out, open(os.path.join(D, 'prg1_judge.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)",
    "out = {'judge': 'prg2_judge2.py', 'dir': D, 'results': R, 'summary': dict(cnt)}\njson.dump(out, open(os.path.join(D, 'prg2_judge2.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)")

for w in ('prg1_build', "'O57zh3b'", 'O57zh2a', 'PRG1_SAMPLE', 'prg1_judge.json'):
    if w in s.replace("BASE = 'O57zh3b'", ''): print('のこり：', w, s.count(w))
open(dst, 'w', encoding='utf-8').write(s)
print('MK_JUDGE2_OK', len(s.splitlines()))
