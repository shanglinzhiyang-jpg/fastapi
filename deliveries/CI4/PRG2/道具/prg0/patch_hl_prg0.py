# CI4 PRG2 PRG-0：ヘッドレス（headless169 を雛形にした headless170）に、読むだけの命令2つ（getPitchReasons・getReasonDictionary）と README の節を足す。
# 審査 B2A3-T15 の指摘3（README の B-2a-3 の行の「どちらも strict の試合の結果・記録の数を変える」）も直す。python3 -I patch_hl_prg0.py <headlessDir>
#  当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os
D = sys.argv[1]


def sub(s, old, new, name):
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'PATCH_FAIL {name}：{n} 回（1回であること）：{old[:70]}')
    return s.replace(old, new)


F = os.path.join(D, 'headless-api.js')
s = open(F, encoding='utf-8').read()
if 'getPitchReasons' in s:
    print('ALREADY'); sys.exit(0)
s = sub(s, "  getBatteryTable(a = {}) { return this._ci4('battery', a); }\n",
        "  getBatteryTable(a = {}) { return this._ci4('battery', a); }\n"
        "  /* CI4 PRG2 PRG-0（読むだけ）：理由の生成 2.0 の文（本体の hlPrg2 が独立した写しを返す。記録・セーブ・乱数を変えない） */\n"
        "  _prg2(what, a) { const N = this._need(); let f; try { f = this.ev('typeof hlPrg2 === \"function\" ? hlPrg2 : null'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには理由の生成 2.0 がない（CI4 PRG2 PRG-0 から）'); const r = f(N, what, a || {}); if (r && r.error) throw new HeadlessError('BAD_ARGS', r.error); return { ok: true, ...r }; }\n"
        "  getPitchReasons(a = {}) { return this._prg2('reasons', a); }\n"
        "  getReasonDictionary(a = {}) { return this._prg2('dict', a); }\n", 'api-methods')
s = sub(s, "case 'getOwnSignHistory': out = this.getOwnSignHistory(A); break;",
        "case 'getOwnSignHistory': out = this.getOwnSignHistory(A); break; case 'getPitchReasons': out = this.getPitchReasons(A); break; case 'getReasonDictionary': out = this.getReasonDictionary(A); break;", 'api-run')
s = sub(s, "'getReasonAudit', 'getCenterStats',", "'getReasonAudit', 'getPitchReasons', 'getReasonDictionary', 'getCenterStats',", 'api-ro')
open(F, 'w', encoding='utf-8').write(s)

R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
t = sub(t, "どちらも strict の試合の結果・記録の数を変える（legacy は同じ）。",
        "(1) は strict の試合で、監督の配球サイン・ピッチアウトの球の区画の中の球種の順位を変えることがある（どれだけ変わるかは未確認）。(2) が変えるのは捕手の評価の比較モデルの記録（`S.leadV2.catchers.*.seqRuns`・`adaptRuns`・`planRuns`）だけで、試合の結果は変えない。legacy は同じ。（headless170 で直した説明。headless169 の README は「どちらも strict の試合の結果・記録の数を変える」と書いていた：審査 B2A3-T15 の指摘3）", 'readme-b2a3')
anchor = "- 「作りなおした試合」（`rebuilt`）は、同じ試合がもう一度始まったときの数。"
i = t.find(anchor)
if i < 0 or t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
j = t.find('\n', i)
t = t[:j + 1] + """
## CI4 PRG2：理由の生成 2.0（headless170〜。読むだけ。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md）
| 命令 | 引数 | 返すもの |
|---|---|---|
| `getPitchReasons` | `game`（試合の鍵。省略で直近3試合すべて）・`team`（守備の球団で絞る）・`limit`（試合ごとの行の上限。既定 600）・`tier`（short・standard・detail。省略で AI の設定の「理由の表示量」）・`mode`（'record' で文面を記録の文面に固定。試験用）・`audit`（false で確かめを省く） | 球ごとに、理由ごとの意味 ID（`R.<規則コード>`）・文面 ID・段（request・agreement）・主体（C 捕手・P 投手・M 監督の指定）・表示の文・全文・1035 の記録の文（`orig`）・差し込みの照らしに通ったか（`ok`）・通らなかった理由（`why`）・選べた文面の数・直前8球に全部出ていたか（`excluded`）・記録で確かめた規則の条件（`audit.fail`＝記録と合わない条件、`audit.skip`＝記録で決まらない条件） |
| `getReasonDictionary` | なし | 辞書の版・登録数（既存 1,035・足した 0）・意味コード数（既存 415・足した 0）・組み立ての門で落ちた数（重複の種類ごと）・既存の文面どうしの重複の組（消さずに登録）・無効数・このセーブの直近3試合で選ばれた文面と意味の数・数え |

- PRG-0 の辞書は 1035 FINAL の既存の 415 規則・1,035 文面だけ（新しい文面 0）。文は、記録の理由と同じ規則の文面から、同じ試合・同じ守備の球団の直前8球に出た文を避けて選ぶ。差し込みの値は、1035 が記録した文を記録の文面に照らして読みもどした値（判断のときの値）だけを使う。判断・記録・セーブ・乱数は変えない（文は呼んだときに作る。セーブに入らない）。
- 元は S.ai1035.recent（記録が詳しく残った試合の直近3つ。各600球まで）。試合の途中の球は、試合が終わるまで入らない。
- 切りかえ：エンジンの `window.__PRG2_OFF` が真なら画面は今までの文（命令の答えは同じ。`off` の欄が真になる）。
""" + t[j + 1:]
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_OK')
