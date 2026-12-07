台帳 512 項目のうち、第1段の試験がつながる項目は 34（計画の各試験の CI の列）。状態は試験の結果の JSON から自動で決めた（`work/ci4/ci4_ledger.py`。更新した台帳は `CI4_TEST_LEDGER_第1段.tsv`）。

| 状態 | 項目の数 |
|---|---|
| 未対応 | 478 |
| 合格（第1段） | 32 |
| 一部合格（第1段。計画で、ビルドで重複を拒否する仕組みは第2段） | 1 |
| 未確認（第1段の試験） | 1 |

| 項目 | 状態 | 根拠 |
|---|---|---|
| CI-080 | 合格（第1段） | C4-b/C5-b 合格：f/fix.json（PASS 1） |
| CI-087 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3） |
| CI-089 | 合格（第1段） | K-3 合格：g/k34.json（PASS 1）・f/real.json（PASS 1） |
| CI-099 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3）；K-2 合格：g/k2.json（PASS 3） |
| CI-120 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3）；K-2 合格：g/k2.json（PASS 3） |
| CI-206 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-207 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-212 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3） |
| CI-215 | 合格（第1段） | C3-a 合格：f/real.json（PASS 2）・f/fix.json（PASS 1） |
| CI-229 | 合格（第1段） | C1-a 合格：f/real.json（PASS 2） |
| CI-232 | 一部合格（第1段。計画で、ビルドで重複を拒否する仕組みは第2段） | C1-b 合格：f/fix.json（PASS 1） |
| CI-237 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-239 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-248 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-249 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-253 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-259 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-260 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-261 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-264 | 合格（第1段） | C2-b 合格：f/fix.json（PASS 1）；C6-a 合格：f/fix.json（PASS 2） |
| CI-265 | 未確認（第1段の試験） | C6-a 未確認：f/fix.json（PASS 1・UNVERIFIED 1） |
| CI-267 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-270 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-271 | 合格（第1段） | C6-a 合格：f/fix.json（PASS 1） |
| CI-276 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3） |
| CI-281 | 合格（第1段） | C1-c 合格：f/real.json（PASS 1）・f/fix.json（PASS 1） |
| CI-298 | 合格（第1段） | C2-a 合格：f/fix.json（PASS 1）；C2-b 合格：f/fix.json（PASS 1） |
| CI-299 | 合格（第1段） | C2-c 合格：f/fix.json（PASS 1） |
| CI-316 | 合格（第1段） | C2-a 合格：f/fix.json（PASS 1）；C2-c 合格：f/fix.json（PASS 1） |
| CI-318 | 合格（第1段） | C2-d 合格：f/fix.json（PASS 2） |
| CI-321 | 合格（第1段） | K-1 合格：g/k1.json（PASS 3）；K-2 合格：g/k2.json（PASS 3） |
| CI-322 | 合格（第1段） | K-3 合格：g/k34.json（PASS 1）・f/real.json（PASS 1） |
| CI-323 | 合格（第1段） | K-3 合格：g/k34.json（PASS 1）・f/real.json（PASS 1） |
| CI-494 | 合格（第1段） | K-3 合格：g/k34.json（PASS 1）・f/real.json（PASS 1） |

- K-4・K-5・K-6・C3-b・C4-a・C5-a・C6-b・U-1・U-2・P-1〜P-3 は計画で台帳の項目につながっていない（— と書いた試験）ので、この表に入らない。結果は §3 の表。
- 残りの項目は「未対応」のまま（第2段より後）。
