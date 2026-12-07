# CI4 第1段.2：u2_data_run.py の写し（書いた時刻はファイルの保存の時刻を見ること）。ci4_c2shotF.js の記録の場面 F・G の表を作る。値の作り方は u2_data_run.py と同じ。
# ちがう所：場面の名前（F・G）、配球サインのタップの行（道具の記録 run.sign）、1035 の記録の forced の行。
# 2026-12-07 08:03 u2_data.py の写し。場面 D は縦 390 と 320 で別の場面になったので、写真の道具の記録の何番目の回（runs の番号）を表にするかを選べるようにした。値の作り方は u2_data.py と同じ。
# python3 -I u2_data_run.py <with の json> <名前（版）> <出力 md> <runs の番号> <CI4 なしの写真の文（空なら書かない）>
# U-2 に渡す「画面が読んだ元のデータ」の表を、写真の道具（ci4_c2shot2.js）の記録から作る（作り物の値は入れない。記録の値をそのまま並べる）。
# python3 -I u2_data.py <with の json> <名前（版）> <出力 md>
import json, sys
src, ver, out, RI, Z4 = sys.argv[1:6]; RI = int(RI)
d = json.load(open(src, encoding='utf-8'))
PT = {'st': 'ストレート', 'sh': 'シュート', 'sl': 'スライダー', 'cu': 'カーブ', 'fk': 'フォーク', 'ct': 'カット', 'sk': 'シンカー', 'cg': 'チェンジアップ'}
def pz(o):
  if not o: return '—'
  return f"{o.get('text')}（球種 {o.get('t')}・ゾーン番号 {o.get('z')}）"
L = [f'# 球跡タブの場面ごとの元のデータ（{ver}）', '',
     '値はゲームが持っている記録を、写真の道具が読んだだけのもの。コースの言葉（内角・外角など）は、ゲームの関数 lvCourse(ゾーン番号, 打者の左右) が返した文字。',
     '「その球を受けた打者」の左右で換算した値を載せる（次の球の判断の場面では、いまの打者と同じ）。', '']
runs = d['runs']
names = {'F': '場面 F：利用者が配球サインをタップしたあと、次の球の判断（最初のサインが手動・作戦）', 'G': '場面 G：配球サインで投げた球で打席が終わり、次の打者の1球目の前（段の元は直前の打席の最後の球）', 'A': '場面 A：こちらが守っていて、次の球の判断がある', 'B': '場面 B：次の球の判断で、首振りがある', 'C': '場面 C：打席が終わり、次の打者の1球目の前（段の元は直前の打席の最後の球）', 'D': '場面 D：捕手の要求と最初のサインの値がちがう、または最初のサインが捕手でない'}
r0 = runs[RI]
sg = r0.get('sign')
if sg:
  L += ['## 配球サインのタップ（写真の道具がした操作）', '', f"- 1球ずつ進めた数 {sg['step']} の時点（打者 {sg.get('batter')}、投手 {sg.get('pitcher')}）で、球跡タブの配球サインの図のコース番号 {sg['z']} をタップしたのと同じ処理をした（ゲームの画面の処理と同じ：配球サインに入れ、次の球の判断を選びなおす）。配球サインは投手が代わるまで残る。", f"- タップの前の次の球の判断：最初のサイン {pz((sg.get('before') or {}).get('initial'))}・出した側 {(sg.get('before') or {}).get('source')}。タップのあと：最初のサイン {pz((sg.get('after') or {}).get('initial'))}・出した側 {(sg.get('after') or {}).get('source')}", '']
for k in ['F', 'G']:
  s = r0['scenes'].get(k)
  if not s: L += [f'## {names[k]}', '', '（この場面は無かった）', '']; continue
  p = s['probe']; po = p.get('pitchOf') or {}
  shots = '、'.join(f'`photos_c2/{x}`' for x in [s['shots'][0].replace('_0.png', '_0〜4.png')])
  others = [f"`photos_c2/{ru['scenes'][k]['shots'][0].replace('_0.png', '_0〜4.png')}`" for ru in [] if ru['scenes'].get(k)]
  L += [f'## {names[k]}', '',
        f"- 写真：{shots}（上から 350 ずつ下へ）" + ('、' + '、'.join(others) if others else '') + (('、' + Z4) if Z4 else ''),
        f"- 1球ずつ進めた数：{s['step']}。いまの打者（V.cur）：{p.get('batter')}、投手：{p.get('pitcher')}",
        f"- 段の元：{'次の球の判断（V.leadCall）' if p.get('path') == 'lead' else '直前の打席の最後の球の記録（V.last）' if p.get('path') == 'hist' else 'なし'}",
        f"- その球を受けた打者：{po.get('batter')}（左右 {po.get('hand')}）、投げた投手：{po.get('pitcher')}", '',
        '| 項目 | 値 |', '|---|---|']
  if p.get('path') == 'lead':
    l = p['lead']; a = l.get('audit') or {}; az = l.get('auditPz') or {}
    L += [f"| 最初のサイン（initial） | {pz(l.get('initial'))} |", f"| 最初のサインを出した側（source） | {l.get('source')} |",
          f"| 合意（agreed） | {pz(l.get('agreed'))} |", f"| 投手の第1希望（pitcherTop） | {pz(l.get('pitcherTop'))} |",
          f"| 首振りの数（rejects） | {l.get('rejects')} |", f"| 首振りの理由の符号（refusal） | {l.get('refusal') or '—'} |",
          f"| 候補（candidates、先頭 4） | {'／'.join(c['text'] for c in (l.get('candidates') or [])[:4] if c)} |",
          f"| 監査の記録：捕手の要求（requested、候補表の {a.get('requested')} 番） | {pz(az.get('req'))} |",
          f"| 監査の記録：最初のサイン（initial、{a.get('initial')} 番） | {pz(az.get('first'))} |",
          f"| 監査の記録：投手（pitcher、{a.get('pitcher')} 番） | {pz(az.get('pitcher'))} |",
          f"| 監査の記録：合意（agreed、{a.get('agreed')} 番） | {pz(az.get('agreed'))} |",
          f"| 監査の記録：要求の理由の文（reason） | {'<br>'.join('「' + x['text'] + '」' for x in a.get('reason') or []) or '（無し）'} |",
          f"| 監査の記録：合意の理由の文（agreement） | {'<br>'.join('「' + x['text'] + '」' for x in a.get('agreement') or []) or '（無し）'} |"]
  elif p.get('path') == 'hist':
    h = p.get('hist') or {}; hp = p.get('histP') or {}; t = h.get('final1035') or {}; tp = hp.get('final1035') or {}
    act = tp.get('actual'); kmh = (t.get('actual') or {}).get('kmh')
    L += [f"| 最初のサイン（call） | {pz(hp.get('call'))} |", f"| 最初のサインを出した側（source） | {h.get('source')} |",
          f"| 合意（agreed） | {pz(hp.get('agreed'))} |", f"| 首振りの数（rejects） | {h.get('rejects')} |", f"| 首振りの理由の符号（refusal） | {h.get('refusal') or '—'} |",
          f"| 1035 の記録：捕手の要求（req） | {pz(tp.get('req'))} |", f"| 1035 の記録：合意（ag） | {pz(tp.get('ag'))} |",
          f"| 1035 の記録：投手の案（prop） | {pz(tp.get('prop'))} |", f"| 1035 の記録：首振り（reject） | {t.get('reject')} |", f"| 1035 の記録：作戦・手動の印（forced） | {t.get('forced')} |",
          f"| 1035 の記録：実投球（actual） | {pz(act)}{('・' + str(kmh) + ' km/h') if kmh else ''} |",
          f"| 1035 の記録：主導（lead）・サインの出し手（source） | {t.get('lead')}・{t.get('source')} |",
          f"| 1035 の記録：理由の文（reason） | {'<br>'.join('「' + x['text'] + '」（' + (x.get('phase') or '—') + '）' for x in t.get('reason') or []) or '（無し）'} |"]
  L += ['']
open(out, 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('wrote', out, len(L))
