## 8. sha256

`SHA256SUMS.txt` に zip の中の全ファイル。主なもの：

| ファイル | sha256 | 納品130a との関係 |
|---|---|---|
| `dot-npb.html`（O57zk2） | `ebc71b498d0f535ad8760e3c6f337566bbe502408c1e84ec1b19e9f89086c69f` | 同じ（CMB-09） |
| `headless/engine.js` | `9fd8fdaa2730c9c561428e5de1315bfa7f1728cda18b4a2353971c0d36c1b266` | 同じ（CMB-09） |
| `headless/headless-campaign.js`（176k・探索の版 2） | `0b488d5332bb80fad5d3a02e1bfc292bf1a792c9c0bb282f26698c7f55d9b351` | 変えた（791 → 892 行。130a は `23996578988fd26a…`） |
| `headless/README.md` | `dac9318b374d83cadc3c042682b7987bcf109509417746965f86b4800ee333d5` | 変えた（130a は `621dd98c2d98ea24…`） |
| `headless/AI_DIRECT_COMMAND.md` | `d5642a5b538e55adbc682da31b9ddac86126f81de8550a7f4599a7edf94a7271` | 変えた（`searchVersion` の 1 段落。130a は `c8ca47f325045c00…`） |
| `headless/schemas/campaign-1.0.schema.json` | `55e9fa1778dd47f3f1c5eb365002a86cbb1548ef66447ede2069c95ca8e413df` | 変えた（`searchVersion`。130a は `2216dd45eeedf720…`） |
| `headless/ai-campaign.js` | `b75675478c57da3dd6c02680d0957b7ff4d30f45bc4c239faaaaee401c54dfba` | 同じ |

ほかのヘッドレスのファイル（41 個）も 130a（headless175）とバイト単位で同じ（ファイルの一覧も同じ 45 個）。zip 全体の sha256 は zip の中に書けないので、渡すときに書く。
