# 修正版 S3 の報告：計画の ID ごとの判定の表を、新しく測った結果の JSON だけから作る（2026-12-07）。
# 判定のきまり（計画の基準は変えない。各試験の JSON の st を数えるだけ）：
#   その ID の行が1つも無い → 未確認（結果なし）。FAIL が1つでもある → 不合格。PASS が1つ以上で FAIL が無い → 合格。INFO だけ → 記録（合否なし）。
# python3 -I s3_idtable.py <out.md>
import json, os, re, sys, collections
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
F, G, R2 = S + '/out/r101f', S + '/out/s31', S + '/out/r102'
M3 = ['legacy', 'shadow', 'physics-v1']
# ID → (計画の試験の要約, [(結果のファイル, ID の頭の一覧)])
ROWS = [
  ('A-1', 'ブラウザ：未知のモード4種と版のちがいのセーブで5つの操作', [(F + '/s3_browser.json', ['A-1', 'A-1x'])]),
  ('A-2', 'ヘッドレス：同じセーブで4つの命令', [(F + '/s3_hl_a.json', ['A-2x-pre', 'A-2x', 'A-2x-0'])]),
  ('A-3', '選びなおして再開（ブラウザ・ヘッドレス）', [(F + '/s3_browser.json', ['A-3']), (F + '/s3_hl_a3.json', ['A-3h'])]),
  ('A-4', 'S2 の U-4a・U-4b・U-4c を S3 の版で', [(R2 + '/s2_open.json', ['U-4a', 'U-4b', 'U-4c'])]),
  ('B-1', '3モード×エラーの点（1日と1週間）', [(F + '/s3_browser.json', ['B-0', 'B-1', 'B-1d'])]),
  ('B-2', '復旧のあと1日（対照と同じ）。B-1・B-1d と同じ行の中で判定（分けて数えられない。3日は X-7）', [(F + '/s3_browser.json', ['B-1', 'B-1d'])]),
  ('B-3', 'ブラウザの乱数（記録だけ）', [(F + '/s3_browser.json', ['B-0s', 'B-3'])]),
  ('B-4', 'エラーの印がつかなかった回が S2 と同じ', [(F + '/s3_browser.json', ['B-4'])]),
  ('B-5', 'kmPlayOne・kmLiveRound のエラー（legacy・shadow）。ブラウザで届く起こし方が無い（計画 7.7）。ヘッドレスの kmPlayOne は G-2a', []),
  ('B-6', 'エラーなしの30日が S2 と同じ', [(F + '/s3_b30.json', ['B-6'])]),
  ('C-1', 'ヘッドレスの advanceGames でエラーの点（3モード）', [(F + '/fhl_%s.json' % m, ['C-1', 'C-1d']) for m in M3]),
  ('C-2', 'AI DIRECT の advance でエラー', [(F + '/fhl_%s.json' % m, ['C-2']) for m in M3]),
  ('C-3', '復旧のあとエラーを外して同じ命令。C-1・C-1d の各行の中で一緒に判定', [(F + '/fhl_%s.json' % m, ['C-1', 'C-1d']) for m in M3]),
  ('D-1', 'ふつうに遊んでエラーの印が出ない。ブラウザ 30日（この行）。ヘッドレス1シーズンは 3.2 の D-1 の表', [(F + '/s3_b30.json', ['D-1b'])]),
  ('D-2', 'S3 の版の全体の回帰試験と本物のペナント（r100 と r102 の比べ：3.2 の D-2 の行。この表は自動で数えられないので未確認と出る）', []),
  # 2026-12-07 06:18 r102 が終わったので、モードの復元の再発防止（S3 の指示）の行を足した（計画の ID ではない）。
  ('mode_restore', 'モードの復元の再発防止（ブラウザ・ヘッドレス、legacy・shadow・physics-v1）', [(R2 + '/mode_restore.json', ['M-1', 'M-2', 'M-3', 'M-4', 'M-5'])]),
  ('D-3', '__DAYTX_OFF の S3 の版が S2 と同じ', [(F + '/s3_b30.json', ['D-3'])]),
  ('D-4', '1035 FINAL の区間・セーブのキー・サッカー', [(F + '/s3_hl_a.json', ['D-4k'])]),
  ('E-1', 'ブラウザの1日の時間（増えた分 ≦ 25%）', [(F + '/s3_b30.json', ['E-1'])]),
  ('E-2', 'ブラウザのメモリ', [(F + '/s3_b30.json', ['E-2'])]),
  ('E-3', 'ヘッドレスの30日の時間（±5%）', [(F + '/s3_e3.json', ['E-3'])]),
  ('F-1', 'エラーの窓の写真（縦 390・320）', [(F + '/s3_shots.json', ['F-1'])]),
  ('G-1', 'R1：最後の試合のあとの1日の処理のエラー（ヘッドレス）', [(F + '/rhl_%s.json' % m, ['G-1']) for m in M3]),
  ('G-2', 'R2：liveStart の前進でのエラー・無効なモード（ヘッドレス）', [(F + '/rhl_%s.json' % m, ['G-2a', 'G-2b']) for m in M3]),
  ('G-3', 'R3：監督の1週間の2日目・3日目のエラー（ブラウザ）', [(F + '/review_br.json', ['G-3'])]),
  ('G-4', 'R4：開幕を待つ日のエラー（ブラウザ）', [(F + '/review_br.json', ['G-4'])]),
  ('G-5', 'R5：記事の候補をためたあとのエラー', [(F + '/review_br.json', ['G-5b'])] + [(F + '/rhl_%s.json' % m, ['G-5h']) for m in M3]),
  ('G-6', 'R8：kmPlayOne の中の evDispatch が投げる', [(F + '/review_br.json', ['G-6b'])] + [(F + '/rhl_%s.json' % m, ['G-6h']) for m in M3]),
  ('G-7', 'R9：取り消しのあとの画面の文', [(F + '/review_br.json', ['G-7'])]),
  ('G-8', 'R10：閉じ忘れの取り消しのあとのエラー', [(F + '/review_br.json', ['G-8'])]),
  ('G-9', '1035 の記録の一覧の保存の状態', [(F + '/review_br.json', ['G-9']), (F + '/s3_g9.json', ['G-9'])]),
]
XROWS = [
  ('X-1', 'A-1 のプロ野球を開く（残りの日あり）を窓を閉じてから比べる', [(G + '/s3_x.json', ['X-1'])]),
  ('X-1 版2', 'X-1 と同じ基準。道具だけ直した：窓が出るまで待ってから読む（O57z4・O57z3）', [(G + '/s3_x1b_O57z4.json', ['X-1']), (G + '/s3_x1b_O57z3.json', ['X-1'])]),
  ('X-1 版3', 'X-1 と同じ基準。道具だけ直した：窓の本文 lines も読む（O57z4・O57z3）', [(G + '/s3_x1c_O57z4.json', ['X-1']), (G + '/s3_x1c_O57z3.json', ['X-1'])]),
  ('X-2', 'B-1 の1週間を、対照を直して', [(G + '/s3_x.json', ['X-2'])]),
  ('X-3', 'B-1d の1日 HOOK:last を、期待の印 [host] hook で', [(G + '/s3_x.json', ['X-3'])]),
  ('X-6', 'E-2 の30日のあいだのヒープの最大', [(G + '/s3_x6.json', ['X-6'])]),
  ('X-7', 'B-2 の3日（1日の取り消しのあと）', [(G + '/s3_x.json', ['X-7'])]),
  ('X-8', 'E-3 の shadow', [(G + '/s3_e3_shadow.json', ['E-3', 'X-8'])]),
]
S31 = [
  ('S31-2', 'S3.1 の物理の失敗の記録と題名', [(G + '/s3_31.json', ['S31-2'])]),
  ('BP4-UI1〜7', 'bp4_ui（O57z4）', [(G + '/bp4_ui.json', ['BP4-UI1', 'BP4-UI2', 'BP4-UI3', 'BP4-UI4', 'BP4-UI5', 'BP4-UI6', 'BP4-UI7'])]),
  ('TX-01〜06', 'bp4_tx（headless147）', [(G + '/bp4_tx.json', ['TX-01', 'TX-02', 'TX-03', 'TX-04', 'TX-05', 'TX-06'])]),
  ('BP4-01〜12', 'bp4_commit（headless147）', [(G + '/bp4_commit.json', ['BP4-%02d' % i for i in range(1, 13)])]),
]
def checks(f):
  try: d = json.load(open(f, encoding='utf-8'))
  except Exception: return None
  return (d.get('checks') or d.get('R') or []) if isinstance(d, dict) else d
def head(i): return re.split(r'[\[ ]', i)[0]
def row(rid, desc, srcs):
  if not srcs: return (rid, desc, '—', '**未確認**（下の文）', [])
  cnt, parts, miss, fails = collections.Counter(), [], [], []
  for f, heads in srcs:
    ch = checks(f)
    if ch is None: miss.append(os.path.basename(f)); continue
    c = collections.Counter()
    for k in ch:
      if head(k['id']) in heads: c[k['st']] += 1; cnt[k['st']] += 1
      if head(k['id']) in heads and k['st'] == 'FAIL': fails.append(k['id'])
    if sum(c.values()): parts.append('%s：%s' % (os.path.basename(f), '・'.join('%s %d' % (s, c[s]) for s in ('PASS', 'FAIL', 'INFO') if c[s])))
    else: parts.append('%s：その ID の行なし' % os.path.basename(f))
  if miss: parts.append('結果なし：' + '・'.join(miss))
  if cnt['FAIL']: v = '**不合格**'
  elif miss and not sum(cnt.values()): v = '**未確認（結果なし）**'
  elif miss: v = '**未確認（一部の結果なし）**'
  elif cnt['PASS']: v = '合格'
  elif cnt['INFO']: v = '記録（合否なし）'
  else: v = '**未確認（その ID の行なし）**'
  return (rid, desc, '<br>'.join(parts), v, fails)
def table(title, rows):
  out = ['### ' + title, '', '| ID | 試験（計画の要約） | 結果の数（ファイル：判定） | 判定 |', '|---|---|---|---|']
  allf = []
  for r in rows:
    rid, desc, parts, v, fails = row(*r); out.append('| %s | %s | %s | %s |' % (rid, desc, parts, v)); allf += fails
  return out, allf
o = ['## 3.1 計画の ID ごとの判定（O57z3・headless146。自動で作った表）', '', '判定は各試験の結果の JSON の st を数えただけ（FAIL が1つでもあれば不合格）。計画の基準は変えていない。', '']
t, f1 = table('A〜G（計画 3章・7.4）', ROWS); o += t + ['']
t, f2 = table('補い X（計画 7.7。S3.1 の版 O57z4・headless147）', XROWS); o += t + ['']
t, f3 = table('S3.1（計画 7.6。O57z4・headless147）', S31); o += t + ['']
o += ['### 不合格の行（ID の全文）', '']
for f in list(dict.fromkeys(f1 + f2 + f3)): o.append('- ' + f)
open(sys.argv[1], 'w', encoding='utf-8').write('\n'.join(o) + '\n')
print('wrote', sys.argv[1], 'fail rows', len(set(f1 + f2 + f3)))
