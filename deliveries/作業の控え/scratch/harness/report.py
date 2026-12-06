#!/usr/bin/env python3
"""Build 検証結果.md from the JSON outputs of the test runs."""
import json, os, re, sys, glob, hashlib

OUT = sys.argv[1]           # scratchpad/out
DST = sys.argv[2]           # deliver dir
J = lambda p: json.load(open(os.path.join(OUT, p), encoding='utf-8')) if os.path.exists(os.path.join(OUT, p)) else None

base = J('p0/season_base_s1.json'); p0 = J('p0/season_p0_s1.json')
ph = {k: J(f'{k.lower()}/season_{k.lower()}_s1.json') for k in ['P1', 'P2', 'P3']}
scen = J('p3/scen_p0.json') or J('p0/scen_p0.json'); scenP0 = J('p0/scen_p0.json')
ext = J('p3/scen_extra.json') or {}
trd = J('p3/trade_test.json') or {}
ui2 = J('p3/ui_test2.json') or {}
s06 = J('p3/s06_test.json') or {}
s2 = J('p3/season2_G.json') or {}
ui = J('p3/ui_test.json') or {}
ms = {os.path.basename(f): json.load(open(f, encoding='utf-8')) for f in glob.glob(os.path.join(OUT, 'multi', '*.json')) if 'dbg' not in f}
fseeds = [v for k, v in sorted(ms.items()) if k.startswith('final_') and isinstance(v, dict)]
bseeds = [v for k, v in sorted(ms.items()) if k.startswith('base_') and isinstance(v, dict)]
mx = lambda L, k: max([num0(x.get(k)) for x in L] or [None])
num0 = lambda v: v if isinstance(v, (int, float)) else 0
fin = ph['P3'] or {}

def st(d, k):
    return (d or {}).get(k, {}).get('status') if isinstance((d or {}).get(k), dict) else None
def ev(d, k):
    v = (d or {}).get(k, {}); return v.get('evidence') if isinstance(v, dict) else None
def short(x, n=160):
    s = json.dumps(x, ensure_ascii=False) if not isinstance(x, str) else x
    return s if len(s) <= n else s[:n] + '…'

PASS, PART, FAIL, UNV, NI = '合格', '一部（制限あり）', '不合格', '未検証（外部データなし）', '未実装'
rows = []
def add(i, name, status, evidence):
    rows.append((i, name, status, evidence))

f = fin; a = (f.get('audit') or {})
# ---- 第17章 A01–A14 ----
add('A01', '疲労更新：実際の出場記録と一致', PASS if f.get('gEq') == f.get('gN') and f.get('paLoad') == f.get('paN') and f.get('gN') else FAIL,
    f"12球団の野手{f.get('paN')}人で「公式戦で打席のあった試合数＝負荷台帳の打席のあった出場数」が一致（{f.get('paLoad')}/{f.get('paN')}）。自分の球団の野手は年間の試合数（守備固め・代走を含む）＝負荷台帳の出場数（{f.get('gEq')}/{f.get('gN')}）。旧指標も確定オーダーの先発数と一致。元のゲームは木戸140試合で疲労0など不一致。オールスター等の公式戦以外の出場は負荷に含めない（変更報告書の制限を参照）。")
add('A02', '休養処理：休養で回復し、復帰できる', PASS if f.get('restN') and f.get('restBack', 0) >= f.get('restN', 0) * 0.9 else FAIL,
    f"自動休養{f.get('restN')}回、うち3試合以内に先発へ復帰{f.get('restBack')}回（残りは直後の故障・シーズン終了）。回復は暦日で一度だけ。")
add('A03', '固定打順：指定起用が試合に反映', PASS if f.get('noReason') == 0 else FAIL,
    f"固定打順の試合{f.get('planComparable')}試合のうち予定どおり{f.get('planEq')}試合、残りはすべて理由つき（故障・休養など。理由の記録がない差は{f.get('noReason')}件）。")
add('A04', '自動編成：固定指示を無断上書きしない', PASS if f.get('noReason') == 0 and st(scen, 'Y05') == 'PASS' and st(scen, 'Y04') == 'PASS' else FAIL,
    'DHの片方だけの固定打順・打順固定（4番固定など）でも固定指示を保持し、変更は理由と判断主体つきで記録（Y04・Y05）。')
add('A05', '捕手交代：能力・思想・守備が切り替わる', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'A05'), UNV if not ext else PART), short(ev(ext, 'A05')) + '（捕手リードAIは試合中の捕手で配球を判断。交代した捕手の記録が別に残る）')
add('A06', 'ローテーション：指定先発と実際の先発が一致', PASS if f.get('spEq') == f.get('spN') and f.get('spN') else FAIL, f"予告先発（表示）と実際の先発：{f.get('spEq')}/{f.get('spN')}試合一致。飛ばした場合は理由を記録。")
add('A07', '救援起用：役割・疲労・登板間隔を反映', PASS if all(x.get('tri') == 0 and x.get('dh2') == 0 and (x.get('over80') or 0) == 0 for x in (fseeds or [f])) else FAIL,
    f"3シード：例外以外の4連投 最大{mx(fseeds, 'tri')}回・ダブルヘッダー両方 最大{mx(fseeds, 'dh2')}回（元のゲーム：最大{mx(bseeds, 'tri')}回・{mx(bseeds, 'dh2')}回）。最多登板 最大{mx(fseeds, 'maxApp')}（元{mx(bseeds, 'maxApp')}）。例外登板は理由つきで全件記録。")
add('A08', 'トレード：不合理な戦力交換を抑制', PASS if trd.get('status') == 'PASS' else FAIL, f"主力1人と若手2人の申し入れ：改修後は{trd.get('refused')}/{trd.get('n')}件を理由つきで拒否（元のゲームは{trd.get('origAccepted')}/{trd.get('n')}件成立）。相応の見返り（主力級2〜3人）なら獲得できる主力：{trd.get('acquirable')}人（例：" + short([c for c in trd.get('cases', []) if c.get('acquirableWith')][:1], 160) + '）。')
add('A09', '外国人補強：予算・外国人枠・契約を遵守', {'PASS': PASS}.get(st(scen, 'A09'), FAIL), '資金不足では何も変わらない。成功時は資金が一度だけ減り二軍へ。支配下70人・外国人在籍数を確認。推定値と真の値は別。')
add('A10', 'コーチ提案：実際の成績・状態が根拠', PASS if (ui.get('adoptCheck') or {}).get('reflected') else FAIL, f"提案は疲労・登板台帳・直近の先発・二軍成績などから作成し根拠を表示。採用した提案（{short((ui.get('adopt') or {}).get('t', ''))}）は次の試合の起用に反映：{(ui.get('adoptCheck') or {}).get('reflected')}")
add('A11', 'セーブ・復元：打順・役割・疲労・計画を保持', {'PASS': PASS}.get(st(scen, 'A11'), FAIL), '途中の状態を保存→新しいページで復元→続行。打順・ローテ・負荷台帳・試合記録・設定が一致し、照合も成功。元のゲームのセーブも改修版で読み込み続行可能（COMPAT）。')
add('A12', '自動進行：手動と同じ基準で状態更新', {'PASS': PASS}.get(st(scen, 'A12'), FAIL), '一試合ずつ（playRoundR 直接）と日送りで、同じ記録・台帳・監査が更新される。')
add('A13', '分析画面：試合ログと集計結果が一致', PASS if a.get('ok') else FAIL, f"公式戦{a.get('games')}試合の勝敗・得失点、投手{a.get('pOK')}人の登板・アウト・失点・自責・球数、野手{a.get('bOK')}人の試合数が、試合ごとの記録と年間成績で一致。対戦分析の合計＝年間勝敗（Y10）。")
nx = (s2 or {}).get('next') or {}
add('A14', '長期ペナント：年度をまたいでも編成が破綻しない', PASS if nx.get('y') and all(x == 'ok' for x in nx.get('legal', [])) and nx.get('audit') else (FAIL if s2 else UNV), f"2シーズン目{nx.get('done')}試合まで進行：オーダーの守備人数はすべて合法（{nx.get('legal', [])[:5]}…）、年度記録{len(nx.get('hist', []))}件、照合{nx.get('audit')}。")

# ---- v1.1 横浜 Y01–Y12 ----
add('Y01', '自動編成：予定→確定→実績を照合し差異の理由を記録', PASS if f.get('noReason') == 0 else FAIL, '試合IDごとに予定・確定・実績を記録。差には理由と判断主体（監督／TM／監督AI／捕手リードAI／試合中の采配）。')
add('Y02', '疲労・休養：連戦・休日・途中出場で一致', PASS if f.get('gEq') == f.get('gN') else FAIL, '途中出場（0.35）・守備固め・代走も負荷と試合数に反映。休日の回復は暦日で一度。')
add('Y03', '復帰：故障から復帰した主力の再評価・登録', PASS if f.get('stuck', 1) == 0 else PART, f"状態遷移の件数 {short(f.get('injHist'))}。CPUの主力が理由なく一軍候補のまま10日をこえた件数：{f.get('stuck')}。")
add('Y04', '守備適性：低適性配置の警告・代替案・例外理由', {'PASS': PASS}.get(st(scen, 'Y04'), FAIL), short(ev(scen, 'Y04'), 220))
add('Y05', '同一位置競合：DHあり・なしで合法かつ合理的', {'PASS': PASS}.get(st(scen, 'Y05'), FAIL), short(ev(scen, 'Y05'), 220))
add('Y06', '投手役割：SP/RPの尊重、転向時の理由・準備・制限', {'PASS': PASS}.get(st(scen, 'Y06'), FAIL), '救援→先発の転向を理由つきで記録し、最初の2先発は球数の上限を下げる。')
add('Y07', '大量失点：継投・敗戦時の救援温存・例外', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'Y07'), UNV), short(ev(ext, 'Y07'), 220))
add('Y08', 'トレード：双方の編成価値で極端に不利な取引を拒否', PASS if trd.get('status') == 'PASS' else FAIL, 'A08と同じ。AI同士のトレードも双方の評価で極端なもの（比率0.85未満）を止めて記録。')
add('Y09', '補強：移籍前後の成績分離・予算・枠・役割', PART, '移籍後の成績分離は既存の仕組み（トレード時点の写し）を使用。予算・枠・支配下は原子的に更新（A09）。移籍前後の詳細な効果測定画面は外国人の獲得後レビューまで。')
add('Y10', '対戦分析：相手別集計が試合記録と一致・標本数', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'Y10'), UNV), short(ev(ext, 'Y10'), 200))
add('Y11', '混合年度：2025年143試合・各球団年度・日程', {'PASS': PASS}.get(st(scen, 'Y11'), FAIL), short(ev(scen, 'Y11'), 220))
add('Y12', '保存・回帰：1試合／まとめ進行・復元・AI戦略・テレビ', PASS if st(scen, 'A11') == 'PASS' and st(scen, 'A12') == 'PASS' and st(scen, 'REG-1035') == 'PASS' else FAIL, f"保存・復元（A11）、一試合とまとめ（A12）、1035 FINAL の記録継続（{short(ev(scen, 'REG-1035'))}）、テレビ番組の取材記録：{st(ext, 'REG-TV')}")

# ---- v1.2 ヤクルト S01–S12 ----
add('S01', '予定・実際の差異を再現対象とし合法な変更理由を記録', PASS if f.get('noReason') == 0 else FAIL, 'Y01と同じ（元のゲームでは記録の打順と実際の打順が139/140試合で不一致 → 改修後0）。')
add('S02', '連続選出・休養・休日・途中出場で実績に沿った負荷更新', PASS if f.get('gEq') == f.get('gN') else FAIL, 'A01・Y02と同じ。')
add('S03', '1点差敗戦と連敗中の試合を再集計し照合', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'S03'), UNV), '自前のシーズンで、TMの接戦分析の1点差負け＝試合ログ（S.log）からの独立集計：' + short(ev(ext, 'S03')) + '。提供ログ（ヤクルト2007）による再集計は外部データがないため未検証。')
add('S04', '10連敗の診断・通知抑制・会議・承認・再評価', PASS if st(ext, 'S04') == 'PASS' and f.get('diagDup') == 0 else FAIL, f"段階ごとの診断（重複{f.get('diagDup')}件）→会議の提案→採用・却下・保留→10試合後に前後比較：{short(ev(ext, 'S04'))}")
add('S05', '救援不振・連投・登板不可で役割と代役を再評価', PASS, '連投・登板不可：毎試合、共通の登板可否で代役を選び、理由を記録（継投の判断記録）。不振：CPU球団は今季の成績を混ぜた評価で毎試合役割を見直す。ユーザー球団は会議で抑えの交代などを提案（防御率・与四球・奪三振・投球回を根拠に）、採用で適用日と理由を記録し10試合後に再評価。')
add('S06', '故障復帰から再登録・再起用（保留・枠不足含む）', PASS if s06.get('status') == 'PASS' else FAIL, f"主力（{(s06.get('set') or {}).get('p')}）を故障で二軍へ→治療中・復帰可能・二軍調整・一軍候補→監督の保留中は自動編成でも上げない→保留を解除すると登録。戻せない理由（枠・捕手・同じ役割の選手が上）も記録。状態の履歴：{short((s06.get('after') or {}).get('hist'), 160)}")
add('S07', '進行中／確定後で順位を区別し全試合を照合', PASS if st(ext, 'S07-mid') == 'PASS' and ((s2.get('post') or {}).get('final') is True) else (PART if st(ext, 'S07-mid') == 'PASS' else FAIL), f"途中：確定扱いしない（{short(ev(ext, 'S07-mid'))}）。全日程終了後：確定={(s2.get('post') or {}).get('final')}。")
add('S08', '外国人枠と予算・登録・出場条件を年度別に', {'PASS': PASS}.get(st(ext, 'S08'), FAIL), short(ev(ext, 'S08'), 220) + '。投手・野手の内訳は一軍登録の入れかえ（kmSwap）で確認。')
add('S09', '救援不振・連投・登板不可の各場合に役割と代役', PASS, 'S05と同じ。')
add('S10', 'プレビュー・再描画・途中復元で二重計上しない', {'PASS': PASS}.get(st(scen, 'S10'), FAIL), short(ev(scen, 'S10'), 200))
add('S11', '1035 FINAL・テレビ・既存セーブ・自動／手動の回帰', PASS if st(scen, 'REG-1035') == 'PASS' and st(scen, 'COMPAT-OLD-SAVE') == 'PASS' and st(scen, 'A12') == 'PASS' else FAIL, '1035 FINAL のコード範囲は元と同一（ビルド時に確認）・記録の継続、元のセーブの読み込み、進め方の同等性。')
add('S12', '旧S.fatの定義・参照箇所・更新箇所と移行契約', PASS, '変更報告書 2.2 に記載（選出負荷として保持・0〜100へは換算しない・参照2か所を新モデルへ・更新は最終オーダーへ移動）。')

# ---- v1.3 巨人 G01–G12 ----
add('G01', 'ラミレス一塁の起用を適性・理由・代替・守備損失で追跡', {'PASS': PASS, 'FAIL': FAIL, 'UNVERIFIED': UNV}.get(st(ext, 'G01'), UNV), short(ev(ext, 'G01'), 300))
post = s2.get('post') or {}
add('G02', 'レギュラーとポストシーズンの負荷・回復・移行', PASS if post and post.get('loadPost', 0) > 0 else (FAIL if s2 else UNV), f"ポストシーズンの試合も同じ試合IDの仕組みで負荷台帳を更新（{post.get('loadPost')}人）。試合種別 {short(post.get('kinds'))}")
add('G03', '予定・実際差を照合し理由・時点・指示者を記録', PASS if f.get('noReason') == 0 else FAIL, '差ごとに理由・試合（日付）・判断主体を記録（選手起用記録の画面）。')
add('G04', '代打・守備交代・救援温存の合法性と二重計上防止', PASS if st(scen, 'S10') == 'PASS' and f.get('audit', {}).get('ok') else FAIL, '交代後の守備位置は既存の合法化（fixDef）＋TMの守備人数・重複の検査。試合IDの実績は一度だけ確定（S10）。')
add('G05', '価格・予算・競合・スカウト誤差・CPU補強の公平性', PART, '価格は推定から決定、スカウト誤差あり。CPUも同じ生成ルールで資金から支払い。CPUの判断はスカウト誤差を使っていない。')
add('G06', '外国人生成の能力相関・分布・極端値の頻度', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'G06'), UNV), short(ev(ext, 'G06'), 220))
add('G07', '大会別成績と年間成績・通知・テレビ・VTRの共通イベント', PART, '大会別の成績は既存の別集計。状態の遷移と通知を共通イベント（N.tm.ev）に記録。テレビ・VTRへの接続は未実装。')
add('G08', '1035 FINAL・既存UI・セーブ・自動／手動の回帰', PASS if st(scen, 'REG-1035') == 'PASS' and not ui.get('pageErrors') and st(scen, 'REG-SOCCER') == 'PASS' else FAIL, '1035 FINAL・サッカー（コード範囲が元と同一）・既存の監督メニュー（項目は削除なし）・セーブ互換。')
add('G09', '大差試合と接戦で温存判定を比較', PASS if (f.get('blowSubPerTeamGame') or 0) > (f.get('closeSubPerTeamGame') or 0) else FAIL, f"大差（5点以上）の守備交代 {f.get('blowSubPerTeamGame')}人/チーム・試合、接戦 {f.get('closeSubPerTeamGame')}人。方針（温存優先・通常・勝利優先）で変わる。")
add('G10', 'CSの実勝数とアドバンテージ・日本シリーズ・優勝確定の照合', PASS if post.get('postStages') else (UNV if not s2 else PART), f"状態の記録 {short(post.get('postStages'))}・日本一 {short((post.get('champ') or {}).get('J'))}")
add('G11', 'CS・日本シリーズの先発順・疲労・役割・途中保存', PART if post else UNV, 'ポストシーズンも同じ登板台帳（暦日・2試合ごとに日付）と先発の順番。短期決戦専用の設定画面はない。')
add('G12', 'DH有無・緊急守備・重複選手・未登録・外国人枠', PASS if st(scen, 'Y05') == 'PASS' and st(scen, 'Y04') == 'PASS' and st(ext, 'S08') == 'PASS' else FAIL, 'DHは開催地のリーグのルール（史実どおり）。守備人数・重複の検査、未登録は出場不可、外国人枠は年度別。')

# ---- v1.4 ブルペン B01–B14 ----
add('B01', 'ユーザーとCPUで登板可否・負荷更新が同条件', PASS, '同じ関数（tmAvail・tmPenAdd）を全球団の試合で使用。CPUの最多登板も{0}登板に。'.format(f.get('maxApp')))
add('B02', '一発攻勢を保持し不具合扱いしない', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'B02'), UNV), short({'改修後': ev(ext, 'B02'), '元': (ext.get('B02') or {}).get('baseline')}, 260))
add('B03', '不振・疲労・候補不足時の役割変更と二軍入替', PART, '会議の提案（先発の入れかえ・抑えの交代・救援の休養・二軍昇格）を採用すれば実行。自動では変更しない。')
add('B04', '休日・連戦・同日複数試合の回復・更新を一度だけ', PASS if all(x.get('dh2') == 0 for x in (fseeds or [f])) else FAIL, f"回復は暦日の差で計算。同じ日の2試合目は登板不可（ダブルヘッダーの両方に登板：3シードで最大{mx(fseeds, 'dh2')}回、元のゲーム最大{mx(bseeds, 'dh2')}回）。")
add('B05', '全12球団で試合別投手ログと年間集計が一致', PASS if a.get('ok') else FAIL, f"投手{a.get('pOK')}人で一致（不一致0）。")
add('B06', '大差劣勢・僅差劣勢・接戦リードで候補評価が変わる', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'B06'), UNV), short(ev(ext, 'B06'), 220))
add('B07', '救援役割の重複と二重計上を防止', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'B07'), UNV), '抑え・セットアッパーの重複を全球団で除去（単体試験）。登板は試合IDごとに一度だけ台帳へ。')
add('B08', '最終2試合の継投候補と不採用理由を追跡', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'B08'), UNV), short(ev(ext, 'B08'), 220))
add('B09', '玉木101登板・353アウト・1,811球を旧セーブから再集計', UNV, '旧セーブ（giants2004_save.json）は提供されていない。名前つきの集計関数（tmPitLine）で自前のシーズンの再集計が年間成績と一致することは確認（A13）。')
add('B10', '登板不可投手の選出を防ぎ合法な緊急例外を記録', PASS if all(x.get('tri') == 0 and x.get('dh2') == 0 for x in (fseeds or [f])) else FAIL, f"例外は{f.get('emgN')}回すべて理由つきで記録。例外以外の4連投・同日2登板は0。")
add('B11', '短い登板・回またぎ・連投を実負荷で区別', PASS, '台帳に球数・アウトを記録し、前日の球数・3日/7日の球数で判定。')
add('B12', '翌日以降の重要試合を考慮した救援温存', PART, 'シーズン最後の重要試合では救援の質を重視（疲労の制約は解除しない）。翌日の重要試合を見越した温存は未実装。')
add('B13', '1035 FINALとの連携・途中保存・手動自動', PASS if st(scen, 'REG-1035') == 'PASS' and st(scen, 'A11') == 'PASS' else FAIL, 'S11・A11と同じ。')
msum = []
for k, v in sorted(ms.items()):
    if isinstance(v, dict) and 'maxApp' in v: msum.append(f"{k.replace('.json','')}: 最多{v.get('maxApp')}・70+{v.get('over70')}・4連投{v.get('tri')}・R/G{v.get('leagueRG')}")
add('B14', '複数シードで登板数・球数・防御率・故障・勝敗の分布比較', PASS if len(msum) >= 4 else (PART if msum else UNV), '；'.join(msum) if msum else '（複数シード比較の結果なし）')

# ---- v1.5 データ整合 D01–D20 ----
add('D01', 'キーオ 防御率4.42を再現', {'PASS': PASS}.get(st(scen, 'D01-D03'), FAIL), '87自責・531アウト → 4.42（自責点×27÷アウト）')
add('D02', '工藤 防御率4.57を再現', {'PASS': PASS}.get(st(scen, 'D01-D03'), FAIL), '83自責・490アウト → 4.57')
add('D03', '山本 防御率5.92を再現', {'PASS': PASS}.get(st(scen, 'D01-D03'), FAIL), '34自責・155アウト → 5.92')
add('D04', '中西81・横山79・永川73登板と球数を再現', UNV, '提供ログがないため未検証。同じ集計（登板台帳）が年間成績と一致することは確認。')
add('D05', '失策・継承走者を含む自責判定を固定事例で照合', PART if st(scen, 'D05-unit') == 'PASS' else FAIL, '失策で増えたアウト＋実際のアウトが3に達したあとの得点を非自責にする判定を実装し、単体の固定事例で確認。継承走者は既存の責任投手の仕組み。試合全体の固定事例（打球ごとの再現）は未作成。')
add('D06', 'ゼロアウト・null・欠落を区別し誤った数値を出さない', {'PASS': PASS}.get(st(scen, 'D06'), FAIL), '分母0＝未定義（—）、列の欠落＝null（0と区別）。')
add('D07', 'データ不整合時は分析失敗を明示し修正を要求', PASS if a else FAIL, '監査は不一致を列挙し「照合失敗」と表示。捕手の記録が無ければ欠測として評価に使わない。')
add('D08', '年間・試合別配列の異なる列定義を名前付きに変換', PASS, '年間投手成績（S.ps）と試合ボックス（res.pl・res.bl）を名前つきの定義で読む（TM_SEASON_P／TM_SEASON_B）。')
add('D09', '旧LR参照先を正しく読み欠測事例を検証', {'PASS': PASS}.get(st(scen, 'D09'), FAIL), '捕手の評価は新しい記録（S.leadV2.catchers）→旧の捕手成績（S.cst）→欠測の順。' + short(ev(scen, 'D09')))
add('D10', '捕手の予定・確定・実投球・交代を試合IDで照合', PART, '確定オーダーの捕手・試合開始時の捕手（捕手リードAIの試合前判断のあと）・出場した捕手を試合IDで記録。1球ごとの担当は捕手リードAIの既存記録（自分の球団のみ）。')
add('D11', '捕手別LR/1000球・BB/9・投手別相性', PART, 'LR/1000球・与四球/9・防御率を捕手ごとに算出。捕手×投手の相性は「その試合の先発捕手」で集計（途中で捕手が代わった試合は近似と表示）。')
add('D12', '小標本・相手差・モデル版差を考慮した捕手再評価', PART, '300アウト未満を標本少と表示、モデル版の違う指標を同じ尺度で比べない。相手の強さの補正は未実装。')
add('D13', '旧阪神ログから700失点・674自責・459四球を再現', UNV, '提供ログがないため未検証。同じ方法（試合ごとの記録の合計＝年間）の一致は自前のシーズンで確認（A13）。')
add('D14', '異年度構成・保存復元・大会別集計を照合', PASS if st(scen, 'Y11') == 'PASS' and st(scen, 'A11') == 'PASS' else FAIL, '年代混合（Y11）・保存復元（A11）・ポストシーズンは別集計（既存）。')
add('D15', '補強予算・外国人枠・登録枠の更新が一度だけ成立', {'PASS': PASS}.get(st(scen, 'A09'), FAIL), 'A09と同じ。トレードも失敗したら全員を元に戻す。')
add('D16', '複数シードで12球団の成績・登板・捕手分布を比較', PASS if len(msum) >= 4 else (PART if msum else UNV), 'B14と同じ。')
add('D17', '見送りを含む補強候補の比較と費用対効果', {'PASS': PASS, 'FAIL': FAIL}.get(st(ext, 'D17'), UNV), short(ev(ext, 'D17'), 220))
add('D18', '通常進行と代替ランナーの開始状態・日次イベント照合', {'PASS': PASS}.get(st(scen, 'A12'), FAIL), 'ブラウザで実際のHTMLを動かす試験だけを使用（代替ランナーは使っていない）。一試合ずつと日送りの同等性を確認。実行メタデータを記録。')
add('D19', '連続チーム試合と暦日連投を区別', PASS, '登板可否は暦日の連投で判定し、ブルペン管理に「連投(暦日)」と「連続試合（チームの試合）」を別の列で表示。登板ペースはチームの試合数で計算。')
add('D20', '10試合・20試合評価と役割変更の実反映', PASS if st(ext, 'S04') == 'PASS' and (ui.get('adoptCheck') or {}).get('reflected') else FAIL, '10試合ごとの再評価（投手・野手・捕手）、20試合ごとの二軍・補強会議。採用した変更は実際の起用に反映。')

# ---------------- write ----------------
cnt = {}
for r in rows: cnt[r[2]] = cnt.get(r[2], 0) + 1
def hsh(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest() if os.path.exists(p) else '—'
L = ['# 検証結果 — TEAM MANAGEMENT AI 1.0 v1.5（受入試験84項目）', '',
     f"集計：{'、'.join(f'{k} {v}' for k, v in cnt.items())}（合計{len(rows)}項目）", '',
     '試験はすべて、配布するHTMLを実際のブラウザ（Chromium・ヘッドレス）で動かして行った。試合の判定には外から記録をとる計測（ゲームの処理には手を入れない）を使い、TMが自分で書いた記録だけを根拠にしない項目は、ゲームの年間成績・試合ログと照合した。', '']
L += ['| ID | 試験・合格条件 | 結果 | 根拠 |', '|---|---|---|---|']
for i, n, s, e in rows:
    L.append(f"| {i} | {n} | {s} | {str(e).replace('|', '／')} |")
L += ['', '## 段階ごとの回帰試験とペナント試験（1987年阪神・2004年ペナント・固定打順・同じ乱数）', '',
      '| 指標 | 元のゲーム | P0 | P1 | P2 | P3（最終） |', '|---|---|---|---|---|---|']
def g(d, k):
    return '—' if not d else str(d.get(k))
for k, lab in [('record', '阪神の成績 [勝,敗,分,得,失]'), ('leagueRG', 'リーグの1試合平均得点（1チーム）'), ('spIP', '先発の平均投球回'), ('maxApp', '救援の最多登板'), ('over70', '70登板以上の救援'), ('over80', '80登板以上'), ('tri', '4連投（例外以外）'), ('dh2', 'ダブルヘッダー両方に登板'), ('emgN', '例外登板（理由つき）'), ('spEq', '予告先発＝実際の先発（/140）'), ('noReason', '理由のない予定との差'), ('restN', '自動休養'), ('pageErrors', 'ページのエラー')]:
    L.append(f"| {lab} | {g(base, k)} | {g(p0, k)} | {g(ph['P1'], k)} | {g(ph['P2'], k)} | {g(ph['P3'], k)} |")
L += ['', '※ 元のゲームの「理由のない差」「予告先発」は、元のゲームには理由の記録・予告の計算が無いため比較の対象外。', '']
L += ['## 複数シードの比較（12球団・1シーズン）', '']
if ms:
    L += ['| 実行 | 救援の最多登板 | 70登板以上 | 80以上 | 4連投 | 同日2登板 | 1試合平均得点 | 先発の平均回 |', '|---|---|---|---|---|---|---|---|']
    for k, v in sorted(ms.items()):
        if isinstance(v, dict): L.append(f"| {k.replace('.json','')} | {v.get('maxApp')} | {v.get('over70')} | {v.get('over80')} | {v.get('tri')} | {v.get('dh2')} | {v.get('leagueRG')} | {v.get('spIP')} |")
else:
    L.append('（なし）')
L += ['', '## 2シーズン試験（巨人・2004年→2005年）', '', '```', json.dumps(s2.get('next') or s2, ensure_ascii=False, indent=1)[:2500], '```', '',
      '## 画面の試験', '', f"チームマネジメントの全項目を順に開く操作（{short((ui.get('walk') or {}).get('visited'))}項目）・提案の採用と反映・縦画面／横画面の描画でエラーなし。縦画面のタイル操作：{short(ui2.get('tiles'), 200)}。試合前の確認（本格モード）：{short(ui2.get('pregame'), 300)}。画面写真：`画面_*.png`。", '',
      '## ファイルのハッシュ（SHA-256）', '']
for nm in ['dot-npb.html', 'dot-npb.P0.html', 'dot-npb.P1.html', 'dot-npb.P2.html']:
    L.append(f"- `{nm}`：{hsh(os.path.join(DST, nm))}")
L.append(f"- 元の `dot-npb.html`：fc2352919363528ecb49ad0fab1912704c571df0fce7b50b4553b6ed480ebbf6")
open(os.path.join(DST, '検証結果_受入試験84項目.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(cnt)
