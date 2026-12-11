// ---------------------------------------------------------------------------------------------
// 国際大会 2（INTL-2）：大会の方式・相手国の選手・試合内容の記録・代表監督・代表の名簿の選択・強化試合
//  ・新しい処理を使う大会：WBC（全回）・プロの五輪（2004・2008・2021・2028）・プレミア12（全回）・侍ジャパンの強化試合（2012年から）。
//    アマチュア・混成の五輪（1992・1996・2000）は、これまでの処理のまま。
//  ・設定「国際大会の処理」（新しい処理／これまでの処理）。これまでの処理を選ぶと、元の関数をそのまま呼ぶ（乱数の使い方も同じ）。
//  ・新しい処理の大会は、大会ごとの乱数（年と大会から作る）で進める。ペナントの乱数は使わない。
//  ・方式は史実の大会を元にした（2021年五輪の決勝トーナメント、2026年の準々決勝からの組み合わせ、2027年からの大会、強化試合の一部はゲーム独自）。
//  ・試合はすべて自動で進む（代表の試合を1球ずつ采配する機能はない）。
// ---------------------------------------------------------------------------------------------
const INTL2 = (() => {
  const VER = 'INTL-2';
  const off = () => typeof window !== 'undefined' && !!window.__INTL2_OFF;
  const on = N => { if (off() || !N || !N.L) return false; try { return intlStore(N).v2 !== 'old'; } catch (e) { return true; } };
  // ---- 国と強さ ----
  const STR = { 韓国: 58, 台湾: 52, 中国: 42, オーストラリア: 48, キューバ: 58, オランダ: 54, アメリカ: 64, ドミニカ共和国: 64, ベネズエラ: 60, プエルトリコ: 59, メキシコ: 57, イタリア: 50, チェコ: 42, イスラエル: 48,
    カナダ: 52, パナマ: 49, コロンビア: 48, イギリス: 44, ニカラグア: 45, 南アフリカ: 36, ブラジル: 41, スペイン: 42, ギリシャ: 36, 欧州代表: 46 };
  try { Object.assign(INTL_CODE, { コロンビア: 'COL', イギリス: 'GBR', 南アフリカ: 'RSA', ブラジル: 'BRA', ギリシャ: 'GRE', 欧州代表: 'EUR' }); } catch (e) { }
  function strOf(c, y, kind) {
    let m = STR[c] != null ? STR[c] : 48;
    if (c === 'キューバ') m += y <= 2009 ? 4 : y >= 2017 ? -5 : 0;
    if (c === '韓国') m += y >= 2006 && y <= 2009 ? 3 : y >= 2017 ? -3 : 0;
    if (c === 'オランダ' && y >= 2013 && y <= 2017) m += 2;
    if (c === '台湾' && y >= 2019) m += 3;
    if (kind !== 'wbc') { if (['アメリカ', 'ドミニカ共和国', 'ベネズエラ', 'プエルトリコ'].includes(c)) m -= 8; else if (['メキシコ', 'カナダ'].includes(c)) m -= 3; }
    return m;
  }
  // ---- 相手国の選手の名前（国ごとの名前の組み合わせ。実在の選手ではない） ----
  const NM = {
    kr: [['キム', 'イ', 'パク', 'チェ', 'チョン', 'カン', 'チョ', 'ユン', 'チャン', 'イム', 'ハン', 'オ', 'ソ', 'シン', 'クォン', 'ファン', 'アン', 'ソン', 'ユ', 'ホン'], ['ジフン', 'ミンジュン', 'ヒョンス', 'ドンウク', 'ジェウォン', 'ソンミン', 'ヨンス', 'テヒョン', 'ジュンホ', 'サンウ', 'ウジン', 'ハソン', 'ドヒョン', 'セヨン', 'ギュミン', 'ヒョンジュン', 'ソクミン', 'テミン', 'ジホ', 'ユンソク'], 'kr'],
    tw: [['陳', '林', '黄', '張', '李', '王', '呉', '劉', '蔡', '楊', '許', '鄭', '謝', '郭', '洪', '曾', '邱', '廖', '頼', '周'], ['俊傑', '志豪', '建宏', '家豪', '宗賢', '冠廷', '偉倫', '承恩', '柏翰', '子豪', '品睿', '晨軒', '立帆', '育成', '智勝', '振昌', '正賢', '文豪', '明哲', '家瑋'], 'cjk'],
    cn: [['王', '李', '張', '劉', '陳', '楊', '趙', '黄', '周', '呉', '徐', '孫', '胡', '朱', '高', '林', '何', '郭', '馬', '羅'], ['偉', '磊', '濤', '浩', '鵬', '傑', '強', '軍', '斌', '輝', '宇航', '子龍', '博文', '振宇', '建国', '海峰', '志遠', '天翔', '明', '剛'], 'cjk'],
    en: [['マイク', 'ジェイク', 'タイラー', 'ライアン', 'ブランドン', 'クリス', 'ジョシュ', 'マット', 'カイル', 'ザック', 'ジャスティン', 'ニック', 'ディラン', 'コナー', 'ルーク', 'ベン', 'ジャック', 'サム', 'ネイト', 'トレバー'], ['ジョンソン', 'ウィリアムズ', 'ブラウン', 'ミラー', 'デービス', 'アンダーソン', 'トンプソン', 'ホワイト', 'ハリス', 'クラーク', 'ウォーカー', 'ヤング', 'ベイカー', 'キャンベル', 'パーカー', 'エバンス', 'ターナー', 'フィリップス', 'スチュワート', 'モーガン', 'クーパー', 'リード', 'ベル', 'マーフィー', 'ブルックス', 'ミッチェル', 'ハミルトン', 'フォスター', 'ケリー', 'スコット'], 'w'],
    la: [['ホセ', 'ルイス', 'カルロス', 'ミゲル', 'フアン', 'ペドロ', 'ラファエル', 'ホルヘ', 'ヨアン', 'フランシスコ', 'アレクセイ', 'フレディ', 'ラモン', 'アンヘル', 'エドウィン', 'ネルソン', 'ウィルソン', 'ジョナサン', 'エリック', 'ヨスバニ'], ['ロドリゲス', 'マルティネス', 'ガルシア', 'ペレス', 'サンチェス', 'ヘルナンデス', 'ゴメス', 'ディアス', 'ラミレス', 'トーレス', 'フローレス', 'リベラ', 'モレノ', 'ヒメネス', 'アルバレス', 'カスティーヨ', 'オルティス', 'グティエレス', 'メンドーサ', 'ロメロ'], 'w'],
    nl: [['ヤン', 'デニス', 'ロビン', 'ケンドール', 'ラース', 'ティム', 'ルーカス', 'ショーン', 'ダニエル', 'ジョナサン', 'リック', 'ボブ', 'ハイス', 'トム', 'ステイン'], ['デヨング', 'ファンデルベルク', 'ヤンセン', 'バッカー', 'フィッセル', 'スミット', 'デフリース', 'メイヤー', 'ボス', 'ムルダー', 'マルティナ', 'シモンズ', 'ヨンキー', 'ドナルド', 'リカルド'], 'w'],
    it: [['マルコ', 'ルカ', 'アレッサンドロ', 'ジョバンニ', 'フランチェスコ', 'マッテオ', 'ロレンツォ', 'アンドレア', 'ステファノ', 'ダビデ', 'ニコラ', 'ファビオ', 'サムエル', 'トマソ', 'パオロ'], ['ロッシ', 'ルッソ', 'フェラーリ', 'エスポジト', 'ビアンキ', 'ロマーノ', 'コロンボ', 'リッチ', 'マリーニ', 'グレコ', 'ブルーノ', 'ガッロ', 'コンティ', 'デルーカ', 'マンチーニ'], 'w'],
    cz: [['ペトル', 'マルティン', 'ヤン', 'トマーシュ', 'ルカーシュ', 'ヤクプ', 'ミハル', 'ダビド', 'オンドジェイ', 'フィリップ', 'パベル', 'ボイチェフ', 'マレク', 'ラディム', 'イジー'], ['ノバーク', 'スボボダ', 'ノボトニー', 'ドボルザーク', 'チェルニー', 'プロハースカ', 'クチェラ', 'ベセリー', 'ホラーク', 'ネメツ', 'ポコルニー', 'マレシュ', 'ポスピーシル', 'ハイエク', 'イエリネク'], 'w'],
    il: [['ジョシュ', 'ザック', 'ベン', 'ダニー', 'イアン', 'ライアン', 'タイ', 'ジェイク', 'ノーム', 'アサフ', 'エリ', 'ギル', 'ダン', 'ロン', 'アダム'], ['コーエン', 'レビ', 'フリードマン', 'ゴールド', 'シャピロ', 'ローゼン', 'カッツ', 'バーグ', 'クライン', 'シュワルツ', 'ワイス', 'ルービン', 'シーゲル', 'ハリス', 'マイヤー'], 'w'],
    gr: [['ニコス', 'ヨルゴス', 'コスタス', 'ディミトリス', 'ヤニス', 'アレクサンドロス', 'ペトロス', 'クリストス', 'パナギオティス', 'ステファノス'], ['パパドプロス', 'ニコラウ', 'ゲオルギウ', 'コンスタンティヌ', 'ディミトリウ', 'パパス', 'アントニウ', 'ヨアヌ', 'ミハイル', 'カラマニス'], 'w'],
  };
  const GRP = { 韓国: 'kr', 台湾: 'tw', 中国: 'cn', アメリカ: 'en', カナダ: 'en', オーストラリア: 'en', イギリス: 'en', 南アフリカ: 'en', キューバ: 'la', ドミニカ共和国: 'la', ベネズエラ: 'la', プエルトリコ: 'la', メキシコ: 'la', パナマ: 'la', コロンビア: 'la', ニカラグア: 'la', ブラジル: 'la', スペイン: 'la', オランダ: 'nl', イタリア: 'it', チェコ: 'cz', イスラエル: 'il', ギリシャ: 'gr' };
  const EU = ['nl', 'it', 'cz', 'gr'];
  function mkName(c, R, used, i) {
    const g = GRP[c] || (c === '欧州代表' ? EU[i % EU.length] : 'en'), L = NM[g];
    for (let t = 0; t < 40; t++) { const a = L[0][Math.floor(R() * L[0].length)], b = L[1][Math.floor(R() * L[1].length)];
      const n = L[2] === 'cjk' ? a + b : L[2] === 'kr' ? `${a}・${b}` : `${a}・${b}`; if (!used.has(n)) { used.add(n); return n; } }
    return `${c}${i + 1}`;
  }
  // 記録の相手国の選手の名前：mkSquad と同じ順で名前を作りなおす（名前は国と年だけで決まる。NM・GRP を変えるときは版を上げる）
  const ONM = new Map();
  function oppName(c, y, i) { if (typeof i !== 'number') return String(i == null ? '？' : i); const k = `${c}|${y}`; let a = ONM.get(k);
    if (!a) { a = []; const NR = sRand(hashStr(`i2nm|${c}|${y}`)), used = new Set(); for (let n = 0; n < 26; n++) a.push(mkName(c, NR, used, n)); ONM.set(k, a); if (ONM.size > 80) ONM.delete(ONM.keys().next().value); }
    return a[i] || `${c}${i + 1}`; }
  // 表示用の短い名前：欧米は姓（中黒の後ろ）、韓国はそのまま、漢字は姓名そのまま
  let I2_K = 0.45; // 国の強さの差の縮め方（2023年WBC形式・種c/d/eで30大会ずつ測って決めた）
  let I2_OFF = 13.5; // 相手国の能力の底上げ（NPBの選手の能力の尺度に合わせる。同上）
  const shortI = n => { const s = String(n || ''); if (/^[一-鿿]+$/.test(s)) return s; const k = s.split('・'); return k.length === 2 && !/^(キム|イ|パク|チェ|チョン|カン|チョ|ユン|チャン|イム|ハン|オ|ソ|シン|クォン|ファン|アン|ソン|ユ|ホン)$/.test(k[0]) ? k[1] : s; };
  const gss = R => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // ---- 相手国の代表（年と国で決まる。大会の中では同じ選手） ----
  function mkSquad(fake, c, y, kind) {
    const m = 50 + (strOf(c, y, kind) - 50) * I2_K + I2_OFF + ((hashStr(`i2v|${c}|${y}`) >>> 0) % 5) - 2, R = sRand(hashStr(`i2ro|${c}|${y}|${kind}`)), NR = sRand(hashStr(`i2nm|${c}|${y}`)), used = new Set();
    const code = (INTL_CODE[c] || 'OPP'), pre = `i2${code}${y % 100}_`, bats = [], sps = [], rps = []; let n = 0;
    const g = (b = 0) => clamp(Math.round(m + gss(R) * 8 + b), 12, 96);
    const mk = (pos, role, bump) => { const id = `${pre}${n}`, isP = pos === 'P'; const p = isP ? { id, pos: 'P', role, con: 8 + Math.floor(R() * 12), pow: 5 + Math.floor(R() * 13), eye: 8 + Math.floor(R() * 12), spd: 30 + Math.floor(R() * 20), fld: 40 + Math.floor(R() * 20), arm: 60, vel: clamp(Math.round(141 + (m + bump - 50) * 0.5 + gss(R) * 3), 126, 163), ctl: g(bump), brk: g(bump), sta: role === 'SP' ? g(12) : g(-14) }
      : { id, pos, con: g(), pow: g(pos === '1B' || pos === 'DH' ? 6 : pos === 'SS' || pos === '2B' ? -5 : 0), eye: g(), spd: g(pos === 'SS' || pos === 'OF' ? 3 : pos === 'C' ? -6 : 0), fld: g(pos === 'SS' || pos === 'C' ? 4 : pos === 'DH' ? -12 : 0), arm: g(), vel: 120, ctl: 20, sta: 20, brk: 10 };
      p.n = mkName(c, NR, used, n); p.age = 21 + Math.floor(R() * 14); p.aff = c; p.syn = 1; p.fr = 1; p.th = R() < (isP ? 0.72 : 0.82) ? 'R' : 'L'; p.bt = p.th === 'L' ? 'L' : R() < 0.3 ? 'L' : 'R';
      try { ensureAb(p); } catch (e) { } fake[id] = p; n++; return p; };
    ['C', 'SS', '2B', '3B', '1B', 'OF', 'OF', 'OF', 'DH', 'C', 'SS', 'OF', '3B'].forEach((ps, i) => bats.push(mk(ps, null, i >= 9 ? -3 : 0)));
    for (let i = 0; i < 5; i++) sps.push(mk('P', 'SP', 1)); for (let i = 0; i < 8; i++) rps.push(mk('P', 'RP', 0));
    return { bats, sps, rps, c, m };
  }
  // ---- 大会の方式 ----
  const WBC_F = {
    2006: { r1: 'rr', r2: 'rr', P: [['A', ['日本', '韓国', '台湾', '中国']], ['B', ['アメリカ', 'メキシコ', 'カナダ', '南アフリカ']], ['C', ['プエルトリコ', 'キューバ', 'オランダ', 'パナマ']], ['D', ['ドミニカ共和国', 'ベネズエラ', 'オーストラリア', 'イタリア']]], r2n: ['1', '2'] },
    2009: { r1: 'de', r2: 'de', P: [['A', ['日本', '中国', '韓国', '台湾']], ['B', ['メキシコ', 'オーストラリア', 'キューバ', '南アフリカ']], ['C', ['カナダ', 'アメリカ', 'ベネズエラ', 'イタリア']], ['D', ['オランダ', 'ドミニカ共和国', 'プエルトリコ', 'パナマ']]], r2n: ['1', '2'] },
    2013: { r1: 'rr', r2: 'de', P: [['A', ['日本', 'ブラジル', 'キューバ', '中国']], ['B', ['台湾', 'オーストラリア', '韓国', 'オランダ']], ['C', ['プエルトリコ', 'スペイン', 'ベネズエラ', 'ドミニカ共和国']], ['D', ['アメリカ', 'メキシコ', 'イタリア', 'カナダ']]], r2n: ['1', '2'] },
    2017: { r1: 'rr', r2: 'rr', P: [['A', ['韓国', 'イスラエル', 'オランダ', '台湾']], ['B', ['日本', 'キューバ', 'オーストラリア', '中国']], ['C', ['アメリカ', 'ドミニカ共和国', 'コロンビア', 'カナダ']], ['D', ['プエルトリコ', 'ベネズエラ', 'メキシコ', 'イタリア']]], r2n: ['E', 'F'] },
    2023: { five: 1, P: [['A', ['台湾', 'オランダ', 'キューバ', 'イタリア', 'パナマ']], ['B', ['日本', '韓国', 'オーストラリア', 'チェコ', '中国']], ['C', ['アメリカ', 'メキシコ', 'コロンビア', 'カナダ', 'イギリス']], ['D', ['プエルトリコ', 'ベネズエラ', 'ドミニカ共和国', 'イスラエル', 'ニカラグア']]] },
    2026: { five: 1, P: [['A', ['プエルトリコ', 'キューバ', 'カナダ', 'パナマ', 'コロンビア']], ['B', ['アメリカ', 'メキシコ', 'イタリア', 'イギリス', 'ブラジル']], ['C', ['日本', '韓国', '台湾', 'オーストラリア', 'チェコ']], ['D', ['ドミニカ共和国', 'ベネズエラ', 'オランダ', 'イスラエル', 'ニカラグア']]], own: '準々決勝からの組み合わせはゲーム独自' },
  };
  function wbcF(y) {
    if (WBC_F[y]) return WBC_F[y];
    const base = WBC_F[2026], others = base.P.filter(p => p[0] !== 'C').flatMap(p => p[1]).sort((a, b) => (hashStr(`${y}|${a}`) >>> 0) - (hashStr(`${y}|${b}`) >>> 0));
    const C = ['日本', '韓国', '台湾', 'オーストラリア', y % 2 ? '中国' : 'チェコ'], rest = others.concat(y % 2 ? ['チェコ'] : ['中国']);
    return { five: 1, P: [['A', rest.slice(0, 5)], ['B', rest.slice(5, 10)], ['C', C], ['D', rest.slice(10, 15)]], own: '出場国と組み合わせはゲーム独自' };
  }
  const OLY_F = { 2004: { rr8: ['日本', 'キューバ', 'オーストラリア', 'カナダ', '台湾', 'オランダ', 'イタリア', 'ギリシャ'] }, 2008: { rr8: ['キューバ', '韓国', 'アメリカ', '日本', '台湾', 'カナダ', 'オランダ', '中国'] },
    2021: { g6: [['A', ['日本', 'ドミニカ共和国', 'メキシコ']], ['B', ['韓国', 'アメリカ', 'イスラエル']]], own: '決勝トーナメントは簡略化（史実は敗者復活のある方式）' },
    2028: { g6: [['A', ['アメリカ', '日本', 'メキシコ']], ['B', ['ドミニカ共和国', '韓国', 'キューバ']]], own: '出場国と方式はゲーム独自' } };
  const P12_F = {
    2015: { g: [['A', ['カナダ', 'キューバ', 'イタリア', 'オランダ', 'プエルトリコ', '台湾']], ['B', ['日本', '韓国', 'ドミニカ共和国', 'メキシコ', 'アメリカ', 'ベネズエラ']]], qf: 1 },
    2019: { g: [['A', ['アメリカ', 'メキシコ', 'オランダ', 'ドミニカ共和国']], ['B', ['日本', '台湾', 'ベネズエラ', 'プエルトリコ']], ['C', ['韓国', 'オーストラリア', 'キューバ', 'カナダ']]], sup: 1 },
    2024: { g: [['A', ['アメリカ', 'ベネズエラ', 'メキシコ', 'パナマ', 'プエルトリコ', 'オランダ']], ['B', ['日本', '台湾', '韓国', 'キューバ', 'ドミニカ共和国', 'オーストラリア']]], sup: 1 },
  };
  function p12F(y) {
    if (P12_F[y]) return P12_F[y];
    const pool = ['アメリカ', 'ベネズエラ', 'メキシコ', 'パナマ', 'プエルトリコ', 'オランダ', 'キューバ', 'ドミニカ共和国', 'オーストラリア'].sort((a, b) => (hashStr(`p${y}|${a}`) >>> 0) - (hashStr(`p${y}|${b}`) >>> 0));
    return { g: [['A', pool.slice(0, 6)], ['B', ['日本', '台湾', '韓国'].concat(pool.slice(6, 9))]], sup: 1, own: '出場国と組み合わせはゲーム独自' };
  }
  // 強化試合（史実を参考にした日程。相手・試合数の一部はゲーム独自）：[md, 相手, 試合数]
  const KYOKA = { 2012: [[106, 'キューバ', 2]], 2013: [[106, '台湾', 3]], 2015: [[23, '欧州代表', 2]], 2016: [[23, '台湾', 2], [106, 'メキシコ', 2], [107, 'オランダ', 2]], 2017: [[21, 'キューバ', 2]], 2019: [[23, 'メキシコ', 2]], 2022: [[106, 'オーストラリア', 2]], 2024: [[23, '欧州代表', 2]], 2025: [[23, 'オランダ', 2], [106, '韓国', 2]] };
  function kyokaPlan(y) {
    if (y < 2012) return []; if (y <= 2026) return (KYOKA[y] || []).map(e => ({ md: e[0], opp: e[1], n: e[2], own: 0 }));
    const L = [], opp = k => ['韓国', '台湾', 'オーストラリア', 'メキシコ', 'オランダ', '欧州代表'][(hashStr(`ky${k}|${y}`) >>> 0) % 6];
    const nichi = (() => { try { return exPlan(y).some(x => x[0] === 'nichibei'); } catch (e) { return false; } })();
    if (intlKind(y) !== 'wbc') L.push({ md: 23, opp: opp('m'), n: 2, own: 1 });
    if (!intlP12Year(y) && !nichi) L.push({ md: 106, opp: opp('n'), n: 2, own: 1 });
    return L;
  }
  const EV_MD = { wbc: 22, oly: 75, p12: 104 };
  const DE_L = ['1回戦', '勝者戦', '敗者戦', '敗者復活戦', '1位決定戦']; // ダブルイリミネーションの試合の名前
  // その年の大会（新しい処理の対象）
  function mainOf(y) { const L = [], k = intlKind(y); if (k === 'wbc') L.push('wbc'); if (k === 'oly' && OLY_F[y]) L.push('oly'); if (intlP12Year(y)) L.push('p12'); return L; }
  const kindName = k => k === 'wbc' ? 'WBC' : k === 'p12' ? 'プレミア12' : k === 'oly' ? '五輪' : k === 'kyoka' ? '強化試合' : k;
  function fullTitle(y, kind, city) { return kind === 'wbc' ? `第${wbcNo(y)}回 ワールド・ベースボール・クラシック` : kind === 'p12' ? `${y}年 WBSCプレミア12` : kind === 'oly' ? `${y === 2021 ? '東京2020' : city || (OLY[y] || {}).city || ''}オリンピック 野球` : `${y}年 侍ジャパン強化試合`; }
  // ---- 代表監督 ----
  const HISTMGR = { '2004:oly': ['長嶋 茂雄', '専任（大会は中畑清ヘッドコーチが指揮）'], '2006:wbc': ['王 貞治', 'ソフトバンク監督と兼任'], '2008:oly': ['星野 仙一', '専任'], '2009:wbc': ['原 辰徳', '巨人監督と兼任'], '2013:wbc': ['山本 浩二', '専任'],
    '2015:p12': ['小久保 裕紀', '専任'], '2017:wbc': ['小久保 裕紀', '専任'], '2019:p12': ['稲葉 篤紀', '専任'], '2021:oly': ['稲葉 篤紀', '専任'], '2023:wbc': ['栗山 英樹', '専任'], '2024:p12': ['井端 弘和', '専任'], '2026:wbc': ['井端 弘和', '専任'] };
  const W3 = [1, 0.7, 0.5];
  // 直近3シーズンの点数：勝率・リーグ優勝・日本一・順位（新しい順に重み 1・0.7・0.5）
  function scoreOf(seas) { const s = seas.slice(-3).reverse(); let v = 0; s.forEach((h, i) => { const pct = h.w / Math.max(1, h.w + h.l); v += W3[i] * ((pct - 0.5) * 20 + (h.lc ? 3 : 0) + (h.jp ? 2 : 0) + (h.rank === 1 ? 1 : h.rank <= 3 ? 0.5 : 0)); }); return Math.round(v * 100) / 100; }
  // CPU 球団の監督の在任中のシーズン（このセーブで記録したシーズン）
  function cpuSeasons(N, tid, y) {
    const M = N.L.mgr && N.L.mgr[tid]; if (!M || !M.n || M.user) return [];
    const out = []; for (const A of N.H || []) { if (!A || !A.st || num(A.y) >= y || num(A.y) < num(M.y0)) continue; const lg = TEAM[tid] && TEAM[tid].lg; const rows = A.st[lg] || []; const i = rows.findIndex(r => r[0] === tid); if (i < 0) continue; const r = rows[i]; out.push({ y: A.y, w: num(r[1]), l: num(r[2]), rank: i + 1, lc: A.champ && A.champ[lg] === tid ? 1 : 0, jp: A.champ && A.champ.J === tid ? 1 : 0 }); }
    return out.sort((a, b) => a.y - b.y);
  }
  function userSeasons(N, y) { const K = N.mgr; return (K && Array.isArray(K.hist) ? K.hist : []).filter(h => num(h.y) < y).map(h => ({ y: h.y, w: num(h.w), l: num(h.l), rank: num(h.rank), lc: num(h.lc), jp: num(h.jp), t: h.t })); }
  const ELIG = s => s.length >= 2 && scoreOf(s) >= 4;
  function candidates(N, y) {
    const C = [];
    if (kmOn(N)) { const s = userSeasons(N, y); C.push({ n: N.mgr.name || '監督', t: N.mgr.team, user: 1, seas: s.length, sc: scoreOf(s), el: ELIG(s) }); }
    for (const t of TEAMS) { if (kmOn(N) && t.id === N.mgr.team) continue; const M = N.L.mgr && N.L.mgr[t.id]; if (!M || !M.n || M.user) continue; const s = cpuSeasons(N, t.id, y); C.push({ n: M.n, t: t.id, user: 0, seas: s.length, sc: scoreOf(s), el: ELIG(s) }); }
    return C;
  }
  function lastMain(K, beforeKey) { const H = (K.mgH || []).filter(h => h.kind !== 'kyoka' && `${h.y}:${h.kind}` !== beforeKey); return H[H.length - 1] || null; }
  function decide(N, y, kind, excludeUser) {
    const K = intlStore(N), key = `${y}:${kind}`, C = candidates(N, y).filter(c => !(excludeUser && c.user)), prev = lastMain(K, key);
    for (const c of C) { c.v = c.sc; if (prev && prev.n === c.n && prev.t === c.t) c.v += /優勝|金/.test(prev.res || '') ? 1.5 : /準優勝|銀|銅|3位/.test(prev.res || '') ? 0.8 : /敗退/.test(prev.res || '') ? -1.5 : 0; }
    const el = C.filter(c => c.el).sort((a, b) => b.v - a.v || (hashStr(`${key}|${a.n}`) >>> 0) - (hashStr(`${key}|${b.n}`) >>> 0));
    let M;
    if (el.length) { const c = el[0]; M = { y, kind, n: c.n, t: c.t, user: c.user, how: 'record', sc: c.sc, st: c.user ? 'offer' : 'cpu' }; }
    else if (HISTMGR[key]) M = { y, kind, n: HISTMGR[key][0], t: null, user: 0, how: 'hist', note: HISTMGR[key][1], st: 'cpu' };
    else { const best = C.filter(c => !c.user).sort((a, b) => b.v - a.v || (hashStr(`${key}|${a.n}`) >>> 0) - (hashStr(`${key}|${b.n}`) >>> 0))[0]; M = best ? { y, kind, n: best.n, t: best.t, user: 0, how: 'fallback', sc: best.sc, st: 'cpu' } : { y, kind, n: '代表監督', t: null, user: 0, how: 'fallback', st: 'cpu' }; }
    M.dl = (EV_MD[kind] || 106) - 1; M.cand = C.map(c => [c.n, c.t, c.user, c.seas, c.sc, c.el ? 1 : 0]).sort((a, b) => b[4] - a[4]).slice(0, 6);
    if (excludeUser) M.decl = 1;
    K.mg = isObj(K.mg) ? K.mg : {}; K.mg[key] = M;
    return M;
  }
  function note(t) { try { CUR_G.morningNotes = CUR_G.morningNotes || []; CUR_G.morningNotes.push(t); } catch (e) { } }
  function offerNote(N, M) {
    const nm = fullTitle(M.y, M.kind);
    note(`【代表監督の打診】\n${nm}の日本代表監督に、あなたが候補に挙がった（直近の成績の点数 ${M.sc}）。\n「国際大会」の画面（代表監督）で、受けるか断るかを選べる。答えないまま大会になったら、受けたものとして進む。\n受けると、代表の名簿・打順・先発の順・抑えを選べる。`);
    try { kmLog(N, `${M.y}年 ${kindName(M.kind)}の日本代表監督に打診された`); } catch (e) { }
  }
  // ---- 代表の名簿 ----
  const avail = p => p && !p.fr && !(num(p.inj) > 0) && !p.syn;
  function aiSquad(N, y, kind) {
    const lim = kind === 'oly' ? INTL_OLY_SEASON[y] : 0;
    if (lim) { const K = intlStore(N), pre = K.pre[String(y)]; if (pre) return { bats: pre.bats.slice(), sps: pre.sps.slice(), rps: pre.rps.slice() }; return intlPick(N, lim, true); }
    const ps = Object.values(N.L.players).filter(p => avail(p) && p.team && TEAM[p.team]);
    return { bats: ps.filter(p => p.pos !== 'P').sort((a, b) => ovrOf(b) - ovrOf(a)).slice(0, 15).map(p => p.id), sps: ps.filter(p => p.pos === 'P' && p.role === 'SP').sort((a, b) => spvOf(b) - spvOf(a)).slice(0, 5).map(p => p.id), rps: ps.filter(p => p.pos === 'P' && p.role !== 'SP').sort((a, b) => rpvOf(b) - rpvOf(a)).slice(0, 8).map(p => p.id) };
  }
  // 選んだ名簿を確かめる：いない・故障・外国人は外して、AIの候補で埋める。シーズン中の五輪は1球団の人数の上限を守る
  function fixSquad(N, y, kind, s, ai) {
    const lim = kind === 'oly' ? INTL_OLY_SEASON[y] : 0, cnt = {}, used = new Set(), fixes = [];
    const P = id => N.L.players[id];
    const take = (ids, n, aiIds, pred) => { const out = []; for (const id of ids || []) { const p = P(id); if (out.length >= n) break; if (!avail(p) || !pred(p) || used.has(id)) { fixes.push(id); continue; } if (lim && num(cnt[p.team]) >= lim) { fixes.push(id); continue; } out.push(id); used.add(id); cnt[p.team] = num(cnt[p.team]) + 1; }
      for (const id of aiIds) { if (out.length >= n) break; const p = P(id); if (!avail(p) || !pred(p) || used.has(id) || (lim && num(cnt[p.team]) >= lim)) continue; out.push(id); used.add(id); cnt[p.team] = num(cnt[p.team]) + 1; } return out; };
    const r = { bats: take(s.bats, 15, ai.bats, p => p.pos !== 'P'), sps: take(s.sps, 5, ai.sps, p => p.pos === 'P'), rps: take(s.rps, 8, ai.rps, p => p.pos === 'P') };
    return { sq: r, fixes };
  }
  function userMgr(N, M) { return !!(M && M.user && kmOn(N) && (M.st === 'accepted' || M.st === 'auto')); }
  function curMgr(N, y, kind) { const K = intlStore(N); return (K.mg || {})[`${y}:${kind}`] || null; }
  // 強化試合の監督：その年・次の年の大会の監督（決まっていなければ次の大会の分を決める）
  function nextMainKey(N, y) { for (const yy of [y, y + 1, y + 2]) for (const k of mainOf(yy)) { const md = EV_MD[k]; if (yy > y || md >= num(N.S && N.S.curMd)) return [yy, k]; } return null; }
  // 打順と守備（AIの案は元のゲームの打順の作り方と同じ）
  function aiOrder(N, sq) { const ps = { bats: sq.bats.map(id => N.L.players[id]).filter(Boolean), sps: sq.sps.map(id => N.L.players[id]).filter(Boolean), rps: sq.rps.map(id => N.L.players[id]).filter(Boolean) }; if (!ps.sps.length) ps.sps = ps.rps.slice(0, 1); const T = japanTeam(ps, 0); return T.lineup.map(id => [id, T.pos[id]]); }
  const NEED = { C: 1, '1B': 1, '2B': 1, '3B': 1, SS: 1, OF: 3, DH: 1 };
  function validOrd(ord, bats) { if (!Array.isArray(ord) || ord.length !== 9) return false; const c = {}, ids = new Set(); for (const [id, pos] of ord) { if (!bats.includes(id) || ids.has(id) || !NEED[pos]) return false; ids.add(id); c[pos] = num(c[pos]) + 1; } return Object.keys(NEED).every(k => c[k] === NEED[k]); }
  // ---- 試合（1試合） ----
  function jTeam(sqP, gi, plan) {
    const T = japanTeam(sqP, gi), bats = sqP.bats.map(p => p.id), sps = sqP.sps.map(p => p.id);
    if (plan) {
      if (validOrd(plan.ord, bats)) { T.lineup = plan.ord.map(x => x[0]); T.pos = {}; for (const [id, pos] of plan.ord) T.pos[id] = pos; T.bench = bats.filter(id => !T.lineup.includes(id)); }
      const rot = (plan.rot || []).filter(id => sps.includes(id)); if (rot.length) T.sp = rot[gi % rot.length];
      if (plan.cl && T.pen.includes(plan.cl)) { T.pen = [plan.cl].concat(T.pen.filter(x => x !== plan.cl)); T.cl = plan.cl; T.su1 = T.pen[1]; T.su2 = T.pen[2]; }
    }
    return T;
  }
  function oTeam(sq, gi, code) { const T = japanTeam(sq, gi); T.id = code; T.def = clamp(Math.round(sq.m), 35, 70); T.carm = 55; return T; }
  const OUTS = a => num(a[Pp.OUT]);
  // ---- 大会の進行 ----
  function Tourney(N, S, kind, y, opt) {
    const me = N.me, fake = {}, R = sRand(hashStr(`intl2|${y}|${kind}|${num(N.L.pid)}|${opt.salt || ''}`)), squads = {}, gcount = {}, acc = {}, stages = [], games = [], gd = [];
    const P = id => id === 'ME' ? me.p : N.L.players[id] || fake[id];
    const sqOf = c => squads[c] || (squads[c] = mkSquad(fake, c, y, kind));
    let jgi = 0, bsME = null, psME = null;
    const teamOfId = {};
    const add = (id, team, pos, b, p) => { const a = acc[id] || (acc[id] = { team, pos: {}, b: null, p: null }); if (pos) a.pos[pos] = num(a.pos[pos]) + 1; if (b && num(b[B.PA]) > 0) a.b = exAdd(a.b, b); if (p && (num(p[Pp.OUT]) > 0 || num(p[Pp.BF]) > 0)) a.p = exAdd(a.p, p); };
    function playG(h, a, lab) { // h/a：国名（'日本' は日本代表）
      const jpH = h === '日本', jpA = a === '日本', isJ = jpH || jpA, bs = {}, ps = {};
      const T = {}, mkT = c => { if (c === '日本') { const t = jTeam(opt.sqP, jgi, opt.plan); t.id = 'JPN'; return t; } const s = sqOf(c), t = oTeam(s, num(gcount[c]), INTL_CODE[c] || 'OPP'); return t; };
      T.h = mkT(h); T.a = mkT(a);
      const ctx = { L: N.L, me: isJ && opt.sel ? { ...me, team: 'JPN', cond: me.cond, lv: 1, p: me.p } : null, P, sink: { bat: id => bs[id] || (bs[id] = newB()), pit: id => ps[id] || (ps[id] = newP()), rel: null, round: 0 } };
      const res = simGame(ctx, T.h, T.a, { maxInn: 12 });
      gcount[h] = num(gcount[h]) + 1; gcount[a] = num(gcount[a]) + 1;
      let hw = res.hs > res.as, tb = res.hs === res.as;
      if (tb) { const pj = jpH ? 0.55 : jpA ? 0.45 : clamp(0.5 + (strOf(h, y, kind) - strOf(a, y, kind)) * 0.01, 0.3, 0.7); hw = R() < pj; }
      const side = id => (T.h.lineup.includes(id) || T.h.bench.includes(id) || T.h.pen.includes(id) || T.h.sp === id || (T.h.pos && T.h.pos[id])) ? h : a;
      for (const [id, b] of Object.entries(bs)) { const t = side(id); add(id, t, (t === h ? T.h : T.a).pos[id], b, null); teamOfId[id] = t; }
      for (const [id, p] of Object.entries(ps)) { const t = side(id); add(id, t, null, null, p); teamOfId[id] = t; }
      const rec = [h, a, res.hs, res.as, tb ? 1 : 0, hw ? 1 : 0, -1];
      { const seen = new Set([...Object.keys(bs).filter(id => num(bs[id][B.PA]) > 0), ...Object.keys(ps).filter(id => num(ps[id][Pp.OUT]) > 0 || num(ps[id][Pp.BF]) > 0)]); for (const id of seen) if (acc[id]) acc[id].gm = num(acc[id].gm) + 1; }
      if (isJ) {
        jgi++;
        const J = jpH ? T.h : T.a, O = jpH ? T.a : T.h, jr = jpH ? res.hs : res.as, or = jpH ? res.as : res.hs, win = jpH ? hw : !hw, opp = jpH ? a : h;
        if (bs.ME) bsME = exAdd(bsME, bs.ME); if (ps.ME) psME = exAdd(psME, ps.ME);
        const ml = res.me && opt.sel ? meLine({ me: res.me }) : '';
        rec[6] = games.length;
        { const gg = { lab, win, hs: jr, as: or, opp }; if (tb) gg.tb = 1; if (opt.sel) gg.me = ml; games.push(gg); } // 既定の値（タイブレークなし・選手モードでない）は残さない
        { const d = detail(res, J, O, jpH, bs, ps, P, opt); d.o = opp; gd.push(d); }
        opt.lines.push(`${lab} ${win ? '○' : '●'} 日本 ${jr}-${or}${tb ? '（タイブレーク）' : ''} ${opp}${ml && opt.sel ? `　あなた：${ml}` : ''}`);
      }
      return { hw, rec };
    }
    // 総当たり
    function rr(teams, lab, pairs) {
      const st = {}; for (const t of teams) st[t] = [t, 0, 0, 0, 0]; const G = [];
      const P2 = pairs || teams.flatMap((t, i) => teams.slice(i + 1).map(u => [t, u]));
      // 日本の試合は日本を先（ホーム）に。ほかは順番どおり
      P2.forEach(([x, u], k) => { const [h, a] = u === '日本' ? [u, x] : x === '日本' ? [x, u] : k % 2 ? [u, x] : [x, u]; const { hw, rec } = playG(h, a, lab); G.push(rec); const W = hw ? h : a, L = hw ? a : h; st[W][1]++; st[L][2]++; st[h][3] += rec[2]; st[h][4] += rec[3]; st[a][3] += rec[3]; st[a][4] += rec[2]; });
      return { st, G };
    }
    function order(st, G, teams) {
      const h2h = (x, u) => { let v = 0; for (const g of G) { if (g[0] === x && g[1] === u) v += g[5] ? 1 : -1; if (g[0] === u && g[1] === x) v += g[5] ? -1 : 1; } return v; };
      return teams.map(t => st[t]).sort((p, q) => q[1] - p[1] || (h2h(q[0], p[0])) || ((q[3] - q[4]) - (p[3] - p[4])) || (q[3] - p[3]) || ((hashStr(`${y}|${p[0]}`) >>> 0) - (hashStr(`${y}|${q[0]}`) >>> 0)));
    }
    function rrStage(teams, lab, sub) { const { st, G } = rr(teams, lab); const ord = order(st, G, teams); stages.push({ lab: sub || lab, type: 'rr', st: ord.map(r => r.slice()), g: G }); return ord.map(r => r[0]); }
    // ダブルエリミネーション（4チーム）：teams = [a, b, c, d]（1回戦は a-b・c-d）
    function deStage(teams, lab, sub) {
      // 記録を小さくするため、試合の名前は DE_L の番号で残す
      const G = [], g = (x, u, li) => { const [h, a] = u === '日本' ? [u, x] : [x, u]; const { hw, rec } = playG(h, a, `${lab} ${DE_L[li]}`); rec.push(li); G.push(rec); return hw ? [h, a] : [a, h]; };
      const [w1, l1] = g(teams[0], teams[1], 0), [w2, l2] = g(teams[2], teams[3], 0);
      const [w3, l3] = g(w1, w2, 1), [w4, l4] = g(l1, l2, 2);
      const [w5, l5] = g(l3, w4, 3), [w6, l6] = g(w3, w5, 4);
      const ord = [w6, l6, l5, l4]; stages.push({ lab: sub || lab, type: 'de', ord, g: G }); return ord;
    }
    function ko(x, u, lab) { const [h, a] = u === '日本' ? [u, x] : [x, u]; const { hw, rec } = playG(h, a, lab); stages.push({ lab, type: 'ko', g: [rec] }); return hw ? [h, a] : [a, h]; }
    return { R, P, playG, rr, order, rrStage, deStage, ko, stages, games, gd, acc, teamOfId, squads, fake, get bsME() { return bsME; }, get psME() { return psME; } };
  }
  // 日本の試合の内容（イニング・打者・投手・本塁打・勝敗投手）
  function detail(res, J, O, jpH, bs, ps, P, opt) {
    const ls = res.ls || [[], []], jl = (jpH ? ls[0] : ls[1]) || [], ol = (jpH ? ls[1] : ls[0]) || [];
    const er = res.err || [0, 0], ri = id => opt.riOf(id);
    const nm0 = id => { const p = P(id); return id === 'ME' ? (p && p.n) || 'あなた' : p ? p.n : '？'; };
    // 相手国の選手は背番号のような通し番号だけを記録し、表示のときに名前を作りなおす（記録を小さくするため。oppName）
    const nm = id => { const m = /^i2[A-Z]+\d+_(\d+)$/.exec(String(id)); return m ? +m[1] : nm0(id); };
    const tz = r => { let k = r.length; while (k > 1 && (r[k - 1] === 0 || r[k - 1] === '')) k--; r.length = k; return r; };
    const jIds = new Set([...J.lineup, ...(J.bench || []), ...J.pen, J.sp]); if (opt.sel) jIds.add('ME');
    const order = id => { const i = J.lineup.indexOf(id); return i >= 0 ? i : 9; };
    const jb = [], ob = [], jp = [], op = [];
    for (const [id, b] of Object.entries(bs)) { if (!(num(b[B.PA]) > 0)) continue; const isJ = jIds.has(id);
      if (isJ) jb.push([ri(id), order(id), J.pos[id] || (J.lineup.includes(id) ? '' : '代'), num(b[B.AB]), num(b[B.H]), num(b[B.D]), num(b[B.T]), num(b[B.HR]), num(b[B.RBI]), num(b[B.BB]) + num(b[B.HBP]), num(b[B.K]), num(b[B.SB]), num(b[B.R])]);
      else ob.push([nm(id), O.lineup.indexOf(id) >= 0 ? O.lineup.indexOf(id) : 9, O.pos[id] || '代', num(b[B.AB]), num(b[B.H]), num(b[B.HR]), num(b[B.RBI]), num(b[B.BB]) + num(b[B.HBP]), num(b[B.K])]); }
    const dec = p => num(p[Pp.W]) ? 'W' : num(p[Pp.L]) ? 'L' : num(p[Pp.SV]) ? 'S' : num(p[Pp.HLD]) ? 'H' : 0;
    for (const [id, p] of Object.entries(ps)) { if (!(OUTS(p) > 0 || num(p[Pp.BF]) > 0)) continue; const row = [OUTS(p), num(p[Pp.H]), num(p[Pp.R]), num(p[Pp.ER]), num(p[Pp.BB]) + num(p[Pp.HBP]), num(p[Pp.K]), num(p[Pp.HR]), num(p[Pp.NP]), dec(p), num(p[Pp.GS])];
      if (jIds.has(id)) jp.push([ri(id), ...row]); else op.push([nm(id), ...row]); }
    jb.sort((a, b) => a[1] - b[1]); ob.sort((a, b) => a[1] - b[1]); jp.sort((a, b) => num(b[10]) - num(a[10])); op.sort((a, b) => num(b[10]) - num(a[10]));
    // 本塁打（打った回）：記録があれば試合の本塁打の記録から
    const hr = [];
    try { for (const e of res.hre || []) { const id = e[0], isJ = jIds.has(id); hr.push([isJ ? 0 : 1, isJ ? ri(id) : nm(id), num(e[2]), num(e[4]) + 1]); } } catch (e) { }
    const dName = k => { for (const [id, p] of Object.entries(ps)) if (num(p[k])) return [jIds.has(id) ? 0 : 1, jIds.has(id) ? ri(id) : nm(id)]; return null; };
    // 試合のMVP：勝った側でいちばん打った打者か、好投した投手
    let mvp = null; { const winJ = (jpH ? res.hs : res.as) > (jpH ? res.as : res.hs); let best = -1;
      for (const [id, b] of Object.entries(bs)) { if (jIds.has(id) !== winJ && !(res.hs === res.as)) continue; const s = num(b[B.H]) + num(b[B.HR]) * 2.2 + num(b[B.RBI]) * 0.9 + num(b[B.BB]) * 0.3; if (s > best) { best = s; mvp = [jIds.has(id) ? 0 : 1, jIds.has(id) ? ri(id) : nm(id), `${num(b[B.AB])}打数${num(b[B.H])}安打${num(b[B.HR]) ? ` ${num(b[B.HR])}本塁打` : ''}${num(b[B.RBI]) ? ` ${num(b[B.RBI])}打点` : ''}`]; } }
      for (const [id, p] of Object.entries(ps)) { if (jIds.has(id) !== winJ) continue; const s = OUTS(p) / 3 * 0.75 + num(p[Pp.K]) * 0.35 - num(p[Pp.R]) * 1.2; if (OUTS(p) >= 15 && s > best) { best = s; mvp = [jIds.has(id) ? 0 : 1, jIds.has(id) ? ri(id) : nm(id), `${fmtIP(OUTS(p))}回 ${num(p[Pp.R])}失点 ${num(p[Pp.K])}奪三振`]; } } }
    const hJ = jb.reduce((s, x) => s + x[4], 0), hO = ob.reduce((s, x) => s + x[4], 0); [jb, ob, jp, op].forEach(a => a.forEach(tz));
    return { home: jpH ? 1 : 0, ls: [jl.slice(), ol.slice()], r: [jpH ? res.hs : res.as, jpH ? res.as : res.hs], h: [hJ, hO], e: [num(jpH ? er[0] : er[1]), num(jpH ? er[1] : er[0])], inn: num(res.inn),
      jb, ob, jp, op, hr, w: dName(Pp.W), l: dName(Pp.L), s: dName(Pp.SV), mvp, lu: J.lineup.map(id => ri(id)), sp: ri(J.sp), cl: J.cl ? ri(J.cl) : -1 };
  }
  // 大会の表彰：MVP・ベストナイン・打撃と投球の上位（全チームの選手から）
  function awards(T, champ, nmOf) {
    const A = T.acc, rows = Object.entries(A);
    const ops = b => { const ab = num(b[B.AB]), h = num(b[B.H]), bb = num(b[B.BB]) + num(b[B.HBP]), pa = num(b[B.PA]); const obp = pa ? (h + bb) / pa : 0, slg = ab ? (h + num(b[B.D]) + 2 * num(b[B.T]) + 3 * num(b[B.HR])) / ab : 0; return obp + slg; };
    const avg = b => num(b[B.AB]) ? num(b[B.H]) / num(b[B.AB]) : 0, era = p => OUTS(p) ? num(p[Pp.ER]) * 27 / OUTS(p) : 99;
    const nm = id => nmOf(id), tm = id => A[id].team;
    const maxPA = Math.max(1, ...rows.map(([, a]) => a.b ? num(a.b[B.PA]) : 0)), qPA = Math.max(6, Math.round(maxPA * 0.5));
    const bats = rows.filter(([, a]) => a.b && num(a.b[B.PA]) >= qPA), pits = rows.filter(([, a]) => a.p);
    const top = (arr, f, n, fmt) => arr.slice().sort((x, y) => f(y) - f(x)).slice(0, n).map(([id, a]) => [nm(id), tm(id), fmt([id, a])]);
    const L = {
      avg: top(bats, ([, a]) => avg(a.b), 5, ([, a]) => fmtAvg(avg(a.b))),
      hr: top(rows.filter(([, a]) => a.b && num(a.b[B.HR]) > 0), ([, a]) => num(a.b[B.HR]) * 100 + ops(a.b), 5, ([, a]) => String(num(a.b[B.HR]))),
      rbi: top(rows.filter(([, a]) => a.b && num(a.b[B.RBI]) > 0), ([, a]) => num(a.b[B.RBI]) * 100 + ops(a.b), 5, ([, a]) => String(num(a.b[B.RBI]))),
      era: top(pits.filter(([, a]) => OUTS(a.p) >= 15), ([, a]) => -era(a.p), 5, ([, a]) => fmtERA(era(a.p))),
      k: top(pits.filter(([, a]) => num(a.p[Pp.K]) > 0), ([, a]) => num(a.p[Pp.K]) * 100 - era(a.p), 5, ([, a]) => String(num(a.p[Pp.K]))),
    };
    const posOf = a => Object.entries(a.pos).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
    const bn = [], usedBn = new Set();
    for (const [ps, n] of [['C', 1], ['1B', 1], ['2B', 1], ['3B', 1], ['SS', 1], ['OF', 3], ['DH', 1]]) {
      const c = bats.filter(([id, a]) => posOf(a) === ps && !usedBn.has(id)).sort(([, x], [, y]) => ops(y.b) - ops(x.b)).slice(0, n);
      for (const [id, a] of c) { usedBn.add(id); bn.push([ps, nm(id), tm(id), `打率${fmtAvg(avg(a.b))} ${num(a.b[B.HR])}本 ${num(a.b[B.RBI])}点`]); } }
    const spC = pits.filter(([, a]) => num(a.p[Pp.GS]) > 0 && OUTS(a.p) >= 9).sort(([, x], [, y]) => (era(x.p) - era(y.p)) || (OUTS(y.p) - OUTS(x.p)))[0];
    const rpC = pits.filter(([, a]) => !num(a.p[Pp.GS]) && OUTS(a.p) >= 4).sort(([, x], [, y]) => (num(y.p[Pp.SV]) * 2 + num(y.p[Pp.HLD]) - era(y.p) * 0.3) - (num(x.p[Pp.SV]) * 2 + num(x.p[Pp.HLD]) - era(x.p) * 0.3))[0];
    if (spC) bn.push(['SP', nm(spC[0]), tm(spC[0]), `${fmtIP(OUTS(spC[1].p))}回 防御率${fmtERA(era(spC[1].p))}`]);
    if (rpC) bn.push(['RP', nm(rpC[0]), tm(rpC[0]), `${fmtIP(OUTS(rpC[1].p))}回 ${num(rpC[1].p[Pp.SV])}S 防御率${fmtERA(era(rpC[1].p))}`]);
    // MVP：優勝チームの中で、打者は打撃、投手は投球の点数がいちばん高い選手
    let mvp = null, best = -1;
    for (const [id, a] of rows) { if (a.team !== champ) continue; let s = -1, txt = '';
      if (a.b && num(a.b[B.PA]) >= Math.max(5, qPA * 0.6)) { s = ops(a.b) * 6 + num(a.b[B.HR]) * 1.5 + num(a.b[B.RBI]) * 0.6; txt = `打率${fmtAvg(avg(a.b))} ${num(a.b[B.HR])}本塁打 ${num(a.b[B.RBI])}打点`; }
      if (a.p && OUTS(a.p) >= 12) { const t = OUTS(a.p) / 3 * 0.45 + num(a.p[Pp.K]) * 0.2 - num(a.p[Pp.ER]) * 1.0 + num(a.p[Pp.W]) * 1.2 + 4; if (t > s) { s = t; txt = `${fmtIP(OUTS(a.p))}回 ${num(a.p[Pp.W])}勝 防御率${fmtERA(era(a.p))}`; } }
      if (s > best) { best = s; mvp = { id, n: nm(id), c: a.team, txt }; } }
    return { L, bn, mvp };
  }
  // ---- 大会を行う（新しい処理） ----
  function runMain(g, N, S, out, kind, salt) {
    const y = num(S.y), key = `${y}:${kind}`, K = intlStore(N), me = N.me, Fo = kind === 'oly' ? OLY_F[y] : kind === 'wbc' ? wbcF(y) : p12F(y);
    let M = curMgr(N, y, kind) || decide(N, y, kind); if (M.st === 'offer') { M.st = 'auto'; }
    const um = userMgr(N, M);
    // 選手モード：選ばれるか（元のゲームと同じ基準。プレミア12はMLBの選手は出ない）
    const pro = me && (me.st === 'pro' || me.st === 'mlb') && me.p && me.p.pos && !me.ikusei; let sel = false;
    if (pro && !(kind === 'p12' && me.st === 'mlb')) { const ps = Object.values(N.L.players).filter(p => !p.fr), grp = me.p.pos === 'P' ? ps.filter(p => p.pos === 'P') : ps.filter(p => p.pos !== 'P'), vals = grp.map(ovrOf).sort((a, b) => b - a); sel = meOvr(me) >= (vals[me.p.pos === 'P' ? 12 : 14] ?? 70) || (kind !== 'p12' && me.st === 'mlb' && meOvr(me) >= 72); }
    // 名簿
    const ai = aiSquad(N, y, kind); let ids = ai, fixes = [], plan = null;
    if (um && K.sel && K.sel[key]) { const f = fixSquad(N, y, kind, K.sel[key], ai); ids = f.sq; fixes = f.fixes; plan = K.sel[key]; }
    const sqP = { bats: ids.bats.map(id => N.L.players[id]).filter(Boolean), sps: ids.sps.map(id => N.L.players[id]).filter(Boolean), rps: ids.rps.map(id => N.L.players[id]).filter(Boolean) };
    if (!sqP.sps.length) sqP.sps = sqP.rps.slice(0, 1);
    if (sel) { const Pm = me.p; if (Pm.pos === 'P') { if (num(Pm.sta) >= 48 && sqP.sps.length && spvOf(Pm) >= spvOf(sqP.sps[sqP.sps.length - 1])) { sqP.sps.pop(); sqP.sps.unshift(Pm); } else { sqP.rps.pop(); sqP.rps.unshift(Pm); } } else { sqP.bats.pop(); sqP.bats.push(Pm); } }
    const ro = [...sqP.bats.map(p => [p, 'B']), ...sqP.sps.map(p => [p, 'SP']), ...sqP.rps.map(p => [p, 'RP'])].map(([p, r]) => [p.id, p.id === 'ME' ? (p.n || 'あなた') : p.n, p.id === 'ME' ? (me.team || null) : p.team || null, p.pos, r]);
    const riMap = {}; ro.forEach((r, i) => riMap[r[0]] = i);
    const lines = [], opt = { sqP, plan: um ? plan : null, sel, lines, riOf: id => riMap[id] != null ? riMap[id] : -1 };
    const oldR = baseballRandom, wasBox = INTL_BOX; let T, result = '', ihe;
    INTL_BOX = { b: {}, p: {}, games: 0, roster: ro.filter(r => r[0] !== 'ME').map(r => [r[0], r[2]]) };
    try {
      baseballRandom = sRand(hashStr(`intl2run|${y}|${kind}|${num(N.L.pid)}${salt ? '|' + salt : ''}`));
      if (salt) opt.salt = salt;
      T = Tourney(N, S, kind, y, opt);
      result = kind === 'wbc' ? runWBC(T, Fo) : kind === 'oly' ? runOly(T, Fo) : runP12(T, Fo);
      const champ = /^(優勝|金メダル)$/.test(result.res);
      const nmOf = id => { const p = T.P(id); return id === 'ME' ? (me.p.n || 'あなた') : p ? p.n : '？'; };
      const aw = awards(T, result.champ, nmOf);
      // 日本の選手の大会の成績
      const jt = [], jpt = []; for (const [id, a] of Object.entries(T.acc)) { if (a.team !== '日本' || riMap[id] == null) continue; if (a.b) { const b = a.b; jt.push([riMap[id], num(a.gm), num(b[B.PA]), num(b[B.AB]), num(b[B.H]), num(b[B.D]), num(b[B.T]), num(b[B.HR]), num(b[B.RBI]), num(b[B.BB]) + num(b[B.HBP]), num(b[B.K]), num(b[B.SB]), num(b[B.R])]); }
        if (a.p) { const p = a.p; jpt.push([riMap[id], num(p[Pp.G]), num(p[Pp.GS]), OUTS(p), num(p[Pp.H]), num(p[Pp.R]), num(p[Pp.ER]), num(p[Pp.BB]) + num(p[Pp.HBP]), num(p[Pp.K]), num(p[Pp.HR]), num(p[Pp.W]), num(p[Pp.L]), num(p[Pp.SV])]); } }
      const G = T.games, w = G.filter(x => x.win).length, l = G.length - w;
      const IH = N.IH = Array.isArray(N.IH) ? N.IH : [];
      const city = kind === 'oly' ? (y === 2021 ? '東京2020' : (OLY[y] || {}).city || '') : undefined;
      ihe = { y, kind, result: result.res, champ, sel, lines: sel ? lines.slice() : lines.slice(-3), games: G, v2: VER, fmt: Fo.own || '', mgr: { n: M.n, t: M.t, user: M.user ? 1 : 0, how: M.how, note: M.note || '', st: M.st },
        stages: T.stages.map(s => ({ lab: s.lab, type: s.type, st: s.st || null, ord: s.ord || null, g: s.g.map(r => r.slice(0, 8)), carry: s.carry || 0 })), gd: T.gd, ro, jt, jpt, aw: { mvp: aw.mvp ? { n: aw.mvp.n, c: aw.mvp.c, txt: aw.mvp.txt, me: aw.mvp.id === 'ME' ? 1 : 0 } : null, bn: aw.bn, L: aw.L }, champTeam: result.champ, fixes: fixes.length };
      if (city !== undefined) { ihe.city = city; const rr = T.stages.find(s => s.type === 'rr' && s.st && s.st.length >= 6); if (rr) ihe.st = rr.st.map(r => [r[0], r[1], r[2]]); }
      IH.push(ihe); if (IH.length > 30) IH.shift();
      prune(N);
      const ttl = fullTitle(y, kind, city);
      if (kind === 'oly') N.splash = { kind: 'oly', y, result: result.res, sel, title: ttl }; else N.splash = { kind, y, result: result.res, sel };
      newsPush(S, `${ttl.replace(/^第\d+回 /, '')}：日本は${result.res}${champ ? '！ 世界一！' : ''}`, sel);
      // 代表監督の記録
      K.mgH = Array.isArray(K.mgH) ? K.mgH : []; K.mgH.push({ y, kind, n: M.n, t: M.t, user: M.user ? 1 : 0, w, l, res: result.res, how: M.how }); if (K.mgH.length > 60) K.mgH.shift();
      if (um) { const KM = N.mgr, medal = /優勝|金|銀|銅|準優勝|3位/.test(result.res); KM.trust = clamp(num(KM.trust) + (champ ? 6 : medal ? 3 : 0), 0, 100);
        if (champ || medal) (KM.titlesL = KM.titlesL || []).push(`${y}年 ${kindName(kind)}${result.res}監督`);
        try { kmLog(N, `${y}年 日本代表監督（${kindName(kind)}）：${result.res}（${w}勝${l}敗）`); } catch (e) { }
        note(`【日本代表監督】\n${ttl}：${result.res}（${w}勝${l}敗）\n${lines.join('\n')}${fixes.length ? `\n（名簿のうち${fixes.length}人は故障などで出られず、ほかの選手で補った）` : ''}`); }
      // 選手モード（元のゲームと同じお知らせ・名声・タイトル）
      if (sel) {
        const b = T.bsME, p = T.psME, sum = me.p.pos === 'P' ? (p ? `${p[Pp.G]}登板 ${fmtIP(p[Pp.OUT])}回 防御率${fmtERA(eraOf(p))} ${p[Pp.K]}奪三振` : '登板なし') : (b ? `${b[B.AB]}打数${b[B.H]}安打 打率${fmtAvg(avgOf(b))} ${b[B.HR]}本塁打 ${b[B.RBI]}打点` : '出場なし');
        const mvp = !!(ihe.aw.mvp && ihe.aw.mvp.me); ihe.sum = sum; ihe.mvp = mvp;
        const nm = kind === 'oly' ? ttl : kind === 'p12' ? 'WBSCプレミア12' : INTL_NAME.wbc;
        out.notes.push(`【日本代表に選出！】\n${y}年の${nm}に、日本代表として出場した。\n${lines.join('\n')}\n結果：${result.res}！\n（あなたの成績：${sum}）${mvp ? '\n大会MVPに選ばれた！' : ''}`);
        const medal = /メダル|準優勝|3位/.test(result.res);
        // 名声はこれまでの処理と同じ決まり（WBC：優勝280・「準」「銀」「銅」の付く結果120、五輪：金300・メダル140、プレミア12：優勝180、ほかは60）
        try { fameGain(g, N, champ ? (kind === 'p12' ? 180 : kind === 'oly' ? 300 : 280) : kind === 'p12' ? 60 : kind === 'oly' ? (medal ? 140 : 60) : (/準|銀|銅/.test(result.res) ? 120 : 60)); } catch (e) { }
        const tag = kind === 'wbc' ? 'WBC' : kind === 'p12' ? 'プレミア12' : '五輪';
        if (champ || (kind === 'oly' && medal)) { try { if (!(typeof isMinor === 'function' && isMinor(me))) g.addMoney(champ ? (kind === 'p12' ? 3e6 : 5e6) : 2e6, true); } catch (e) { } me.titles.push([y, `${tag}${result.res}`]); }
        if (mvp) me.titles.push([y, `${tag} MVP`]);
        try { hist(g, `${y}年 日本代表として${nm.replace(/（.*）/, '')}に出場（${result.res}）`, 'work'); meNews(N, g, kind === 'oly' ? `五輪：${result.res}` : `日本代表${kind === 'p12' ? '（プレミア12）' : ''}：${result.res}`); } catch (e) { }
        if (kind === 'oly') { try { if (typeof isMinor === 'function' && isMinor(me)) me.scout = num(me.scout) + (medal ? 10 : 5); } catch (e) { } }
      }
      intlAfter(N, S, kind, ihe);
    } finally { baseballRandom = oldR; INTL_BOX = wasBox; }
    return ihe;
  }
  // 日本の結果の文字
  function runWBC(T, F) {
    const P = F.P, pos = {}; let res = '1次ラウンド敗退', champ = null;
    if (F.five) {
      const top = {}; for (const [n, teams] of P) { const o = T.rrStage(teams, '1次ラウンド', `1次ラウンド プール${n}`); top[n] = o; }
      if (!['A', 'B', 'C', 'D'].some(n => top[n].slice(0, 2).includes('日本'))) return { res, champ: finalOf() };
      res = 'ベスト8';
      const q = [[top.A[0], top.B[1]], [top.B[0], top.A[1]], [top.C[0], top.D[1]], [top.D[0], top.C[1]]].map(([a, b]) => T.ko(a, b, '準々決勝'));
      const alive = t => q.some(r => r[0] === t);
      if (!alive('日本')) return { res, champ: semis() };
      return semis();
      function semis() { const s1 = T.ko(q[1][0], q[2][0], '準決勝'), s2 = T.ko(q[0][0], q[3][0], '準決勝'); if (s1[1] === '日本' || s2[1] === '日本') { res = 'ベスト4'; } const f = T.ko(s1[0], s2[0], '決勝'); if (f[0] === '日本') res = '優勝'; else if (f[1] === '日本') res = '準優勝'; return { res, champ: f[0] }; }
      function finalOf() { const q2 = [[top.A[0], top.B[1]], [top.B[0], top.A[1]], [top.C[0], top.D[1]], [top.D[0], top.C[1]]].map(([a, b]) => T.ko(a, b, '準々決勝')); const s1 = T.ko(q2[1][0], q2[2][0], '準決勝'), s2 = T.ko(q2[0][0], q2[3][0], '準決勝'); return T.ko(s1[0], s2[0], '決勝')[0]; }
    }
    const top = {}; for (const [n, teams] of P) top[n] = F.r1 === 'de' ? T.deStage(teams, '1次ラウンド', `1次ラウンド プール${n}`) : T.rrStage(teams, '1次ラウンド', `1次ラウンド プール${n}`);
    const jp1 = ['A', 'B', 'C', 'D'].some(n => top[n].slice(0, 2).includes('日本'));
    const p1 = [top.A[0], top.B[1], top.B[0], top.A[1]], p2 = [top.C[0], top.D[1], top.D[0], top.C[1]], n2 = F.r2n || ['1', '2'];
    const r2 = (teams, n) => F.r2 === 'de' ? T.deStage(teams, '2次ラウンド', `2次ラウンド プール${n}`) : T.rrStage(teams, '2次ラウンド', `2次ラウンド プール${n}`);
    const o1 = r2(p1, n2[0]), o2 = r2(p2, n2[1]);
    if (jp1) res = '2次ラウンド敗退';
    const s1 = T.ko(o1[0], o2[1], '準決勝'), s2 = T.ko(o2[0], o1[1], '準決勝');
    if (s1[1] === '日本' || s2[1] === '日本') res = 'ベスト4';
    const f = T.ko(s1[0], s2[0], '決勝'); if (f[0] === '日本') res = '優勝'; else if (f[1] === '日本') res = '準優勝';
    return { res, champ: f[0] };
  }
  function runOly(T, F) {
    let res = '';
    if (F.rr8) { const o = T.rrStage(F.rr8, '予選リーグ'); const rk = o.indexOf('日本') + 1; res = rk > 4 ? `予選リーグ${rk}位（敗退）` : '';
      const s1 = T.ko(o[0], o[3], '準決勝'), s2 = T.ko(o[1], o[2], '準決勝'), br = T.ko(s1[1], s2[1], '3位決定戦'), f = T.ko(s1[0], s2[0], '決勝');
      if (rk <= 4) res = f[0] === '日本' ? '金メダル' : f[1] === '日本' ? '銀メダル' : br[0] === '日本' ? '銅メダル' : '4位';
      return { res, champ: f[0] }; }
    const top = {}; for (const [n, teams] of F.g6) top[n] = T.rrStage(teams, 'グループリーグ', `グループ${n}`);
    const inK = ['A', 'B'].some(n => top[n].slice(0, 2).includes('日本')); res = inK ? '' : '予選敗退（5位）';
    const s1 = T.ko(top.A[0], top.B[1], '準決勝'), s2 = T.ko(top.B[0], top.A[1], '準決勝'), br = T.ko(s1[1], s2[1], '3位決定戦'), f = T.ko(s1[0], s2[0], '決勝');
    if (inK) res = f[0] === '日本' ? '金メダル' : f[1] === '日本' ? '銀メダル' : br[0] === '日本' ? '銅メダル' : '4位';
    return { res, champ: f[0] };
  }
  function runP12(T, F) {
    let res = 'オープニングラウンド敗退'; const top = {}, grpG = {};
    for (const [n, teams] of F.g) { top[n] = T.rrStage(teams, 'オープニングR', `オープニングラウンド グループ${n}`); grpG[n] = T.stages[T.stages.length - 1].g; }
    if (F.qf) {
      const A = top.A, Bb = top.B, q = [[Bb[0], A[3]], [A[1], Bb[2]], [A[0], Bb[3]], [Bb[1], A[2]]].map(([a, b]) => T.ko(a, b, '準々決勝'));
      const inQ = [...A.slice(0, 4), ...Bb.slice(0, 4)].includes('日本'); if (inQ) res = 'ベスト8';
      const s1 = T.ko(q[0][0], q[1][0], '準決勝'), s2 = T.ko(q[2][0], q[3][0], '準決勝'), br = T.ko(s1[1], s2[1], '3位決定戦'), f = T.ko(s1[0], s2[0], '決勝');
      if ([s1, s2].some(s => s.includes('日本'))) res = f[0] === '日本' ? '優勝' : f[1] === '日本' ? '準優勝' : br[0] === '日本' ? '3位' : '4位';
      return { res, champ: f[0] };
    }
    // スーパーラウンド：同じグループの相手との結果を持ちこし、ほかのグループの相手と対戦
    const names = Object.keys(top), adv = names.flatMap(n => top[n].slice(0, 2)), gOf = {}; names.forEach(n => top[n].slice(0, 2).forEach(t => gOf[t] = n));
    const carry = names.flatMap(n => grpG[n].filter(r => adv.includes(r[0]) && adv.includes(r[1]) && gOf[r[0]] === gOf[r[1]]));
    const pairs = []; adv.forEach((t, i) => adv.slice(i + 1).forEach(u => { if (gOf[t] !== gOf[u]) pairs.push([t, u]); }));
    const { st, G } = T.rr(adv, 'スーパーR', pairs);
    for (const r of carry) { const hw = !!r[5]; const W = hw ? r[0] : r[1], L = hw ? r[1] : r[0]; st[W][1]++; st[L][2]++; st[r[0]][3] += r[2]; st[r[0]][4] += r[3]; st[r[1]][3] += r[3]; st[r[1]][4] += r[2]; }
    const o = T.order(st, G.concat(carry), adv); T.stages.push({ lab: 'スーパーラウンド', type: 'rr', st: o.map(r => r.slice()), g: G, carry: carry.length });
    const ord = o.map(r => r[0]), rk = ord.indexOf('日本') + 1; if (rk) res = `スーパーラウンド${rk}位`;
    const br = T.ko(ord[2], ord[3], '3位決定戦'), f = T.ko(ord[0], ord[1], '決勝');
    if (rk && rk <= 2) res = f[0] === '日本' ? '優勝' : '準優勝'; else if (rk && rk <= 4) res = br[0] === '日本' ? '3位' : '4位';
    return { res, champ: f[0] };
  }
  // 古い大会の試合内容を軽くする（新しい順に10大会まで細かい記録を残す）
  function prune(N) { const L = (N.IH || []).filter(e => e && e.v2 && e.gd); for (const e of L.slice(0, Math.max(0, L.length - 10))) { e.gd = e.gd.map(d => ({ home: d.home, ls: d.ls, r: d.r, h: d.h, e: d.e, inn: d.inn, w: d.w, l: d.l, s: d.s, hr: d.hr, mvp: d.mvp, light: 1 })); } }
  // ---- 強化試合 ----
  function runKyoka(g, N, S, out, ev) {
    const y = num(S.y), K = intlStore(N), me = N.me, nk = nextMainKey(N, y);
    let M = null; if (nk) { M = curMgr(N, nk[0], nk[1]); if (!M) { M = decide(N, nk[0], nk[1]); if (M.user) offerNote(N, M); } }
    if (!M) { const last = (K.mgH || []).slice(-1)[0]; M = last ? { n: last.n, t: last.t, user: last.user, how: last.how, st: 'cpu' } : { n: '代表監督', t: null, user: 0, how: 'fallback', st: 'cpu' }; }
    const um = userMgr(N, M) || (M.user && M.st === 'offer' && kmOn(N));
    const key = `${y}:kyoka${ev.md}`, ai = aiSquad(N, y, 'kyoka'); let ids = ai, plan = null;
    const sk = um ? (K.sel && (K.sel[key] || (nk && K.sel[`${nk[0]}:${nk[1]}`]))) : null; if (sk) { ids = fixSquad(N, y, 'kyoka', sk, ai).sq; plan = sk; }
    const sqP = { bats: ids.bats.map(id => N.L.players[id]).filter(Boolean), sps: ids.sps.map(id => N.L.players[id]).filter(Boolean), rps: ids.rps.map(id => N.L.players[id]).filter(Boolean) };
    const pro = me && me.st === 'pro' && me.p && me.p.pos && !me.ikusei; let sel = false;
    if (pro) { const ps = Object.values(N.L.players).filter(p => !p.fr), grp = me.p.pos === 'P' ? ps.filter(p => p.pos === 'P') : ps.filter(p => p.pos !== 'P'), vals = grp.map(ovrOf).sort((a, b) => b - a); sel = meOvr(me) >= (vals[me.p.pos === 'P' ? 12 : 14] ?? 70); }
    if (sel) { const Pm = me.p; if (Pm.pos === 'P') { sqP.rps.pop(); sqP.rps.unshift(Pm); } else { sqP.bats.pop(); sqP.bats.push(Pm); } }
    const ro = [...sqP.bats.map(p => [p, 'B']), ...sqP.sps.map(p => [p, 'SP']), ...sqP.rps.map(p => [p, 'RP'])].map(([p, r]) => [p.id, p.id === 'ME' ? (p.n || 'あなた') : p.n, p.id === 'ME' ? (me.team || null) : p.team || null, p.pos, r]);
    const riMap = {}; ro.forEach((r, i) => riMap[r[0]] = i); const lines = [], opt = { sqP, plan: um ? plan : null, sel, lines, riOf: id => riMap[id] != null ? riMap[id] : -1, salt: `k${ev.md}` };
    const oldR = baseballRandom, wasBox = INTL_BOX; let e;
    INTL_BOX = { b: {}, p: {}, games: 0, roster: ro.filter(r => r[0] !== 'ME').map(r => [r[0], r[2]]) };
    try {
      baseballRandom = sRand(hashStr(`intl2ky|${y}|${ev.md}|${num(N.L.pid)}`));
      const T = Tourney(N, S, 'kyoka', y, opt);
      for (let i = 0; i < ev.n; i++) T.ko('日本', ev.opp, `第${i + 1}戦`);
      const G = T.games, w = G.filter(x => x.win).length, l = G.length - w, d = 0;
      const nmOf = id => { const p = T.P(id); return id === 'ME' ? (me.p.n || 'あなた') : p ? p.n : '？'; };
      const jt = []; for (const [id, a] of Object.entries(T.acc)) { if (a.team !== '日本' || riMap[id] == null || !a.b) continue; const b = a.b; jt.push([riMap[id], num(a.gm), num(b[B.PA]), num(b[B.AB]), num(b[B.H]), num(b[B.D]), num(b[B.T]), num(b[B.HR]), num(b[B.RBI]), num(b[B.BB]) + num(b[B.HBP]), num(b[B.K]), num(b[B.SB]), num(b[B.R])]); }
      const jpt = []; for (const [id, a] of Object.entries(T.acc)) { if (a.team !== '日本' || riMap[id] == null || !a.p) continue; const p = a.p; jpt.push([riMap[id], num(p[Pp.G]), num(p[Pp.GS]), OUTS(p), num(p[Pp.H]), num(p[Pp.R]), num(p[Pp.ER]), num(p[Pp.BB]) + num(p[Pp.HBP]), num(p[Pp.K]), num(p[Pp.HR]), num(p[Pp.W]), num(p[Pp.L]), num(p[Pp.SV])]); }
      e = { y, kind: 'kyoka', md: ev.md, opp: ev.opp, own: ev.own ? 1 : 0, result: `${w}勝${l}敗`, games: G, gd: T.gd, ro, jt, jpt, lines: lines.slice(), sel, v2: VER, mgr: { n: M.n, t: M.t, user: M.user ? 1 : 0, how: M.how } };
      K.kx = Array.isArray(K.kx) ? K.kx : []; K.kx.push(e); if (K.kx.length > 24) K.kx.splice(0, K.kx.length - 24);
      for (const o of K.kx.slice(0, Math.max(0, K.kx.length - 8))) if (o.gd && !o.gd[0]?.light) o.gd = o.gd.map(dd => ({ home: dd.home, ls: dd.ls, r: dd.r, h: dd.h, e: dd.e, inn: dd.inn, w: dd.w, l: dd.l, s: dd.s, hr: dd.hr, mvp: dd.mvp, light: 1 }));
      K.mgH = Array.isArray(K.mgH) ? K.mgH : []; K.mgH.push({ y, kind: 'kyoka', n: M.n, t: M.t, user: M.user ? 1 : 0, w, l, res: `${ev.opp}と${w}勝${l}敗`, how: M.how }); if (K.mgH.length > 60) K.mgH.shift();
      newsPush(S, `【侍ジャパン強化試合】日本代表は${ev.opp}と${ev.n}試合（${w}勝${l}敗）`, sel);
      const my = tmMyTeam(N); const mine = my ? ro.filter(r => r[2] === my).map(r => r[1]) : [];
      if (um || mine.length) note(`【侍ジャパン強化試合】\n日本代表が${ev.opp}と${ev.n}試合を行った（${w}勝${l}敗）。${um ? '\nあなたが代表監督として指揮した。' : ''}\n${lines.join('\n')}${mine.length ? `\n自軍から：${mine.join('・')}` : ''}\n（成績は公式戦に入らない）`);
      if (sel) { const b = T.bsME, p = T.psME; out.notes.push(`【侍ジャパン強化試合に出場】\n${ev.opp}との${ev.n}試合に日本代表として出場した。\n${lines.join('\n')}\n（あなたの成績：${me.p.pos === 'P' ? (p ? `${p[Pp.G]}登板 ${fmtIP(p[Pp.OUT])}回 ${p[Pp.ER]}自責` : '登板なし') : (b ? `${b[B.AB]}打数${b[B.H]}安打${b[B.HR] ? ` ${b[B.HR]}本塁打` : ''}` : '出場なし')}）`); try { fameGain(g, N, 25); } catch (er) { } }
      e.box = { b: INTL_BOX.b, p: INTL_BOX.p, games: INTL_BOX.games }; e.roster = INTL_BOX.roster;
    } finally { baseballRandom = oldR; INTL_BOX = wasBox; }
    return e;
  }
  // ---- 毎日：代表監督を決める・打診・強化試合 ----
  function daily(g, N, S, md, out) {
    if (!on(N) || !S) return; const y = num(S.y), K = intlStore(N);
    for (const k of mainOf(y)) { const key = `${y}:${k}`, emd = EV_MD[k]; if (md >= emd - 12 && md < emd && !(isObj(K.mg) && K.mg[key]) && !(N.IH || []).some(e => e.y === y && e.kind === k)) { const M = decide(N, y, k); if (M.user) offerNote(N, M); else if (kmOn(N)) { try { kmLog(N, `${y}年 ${kindName(k)}の日本代表監督：${M.n}${M.t && TEAM[M.t] ? `（${TEAM[M.t].short}）` : ''}`); } catch (e) { } } } }
    const ev = S.ev = isObj(S.ev) ? S.ev : {};
    for (const e of kyokaPlan(y)) { const id = `i2ky_${e.md}`; if (md >= e.md && md < e.md + 6 && !ev[id] && (ev[id] = 1)) { try { runKyoka(g, N, S, out, e); } catch (er) { console.error('[intl2] kyoka', er); } } }
  }
  // ---- 元の関数を包む ----
  { const _ie = intlEvent; intlEvent = function (g, N, S, out) { const kind = intlKind(num(S && S.y)); if (!kind || !on(N) || (kind === 'oly' && !OLY_F[num(S.y)])) return _ie.apply(this, arguments); return runMain(g, N, S, out, kind); }; }
  { const _pe = p12Event; p12Event = function (g, N, S, out) { if (!on(N)) return _pe.apply(this, arguments); return runMain(g, N, S, out, 'p12'); }; }
  // シーズン中の五輪：代表監督が選んだ名簿で一軍から外す（1球団の上限は同じ）。故障中の選手は選ばない
  { const _ip = intlPick; intlPick = function (N, lim, raw) { const r = _ip.apply(this, arguments); if (raw || !on(N) || !N.S) return r; try { const y = num(N.S.y), key = `${y}:oly`, K = intlStore(N), M = curMgr(N, y, 'oly'); if (userMgr(N, M) || (M && M.user && M.st === 'offer' && kmOn(N))) { if (M.st === 'offer') M.st = 'auto'; if (K.sel && K.sel[key]) return fixSquad(N, y, 'oly', K.sel[key], r).sq; } } catch (e) { console.error('[intl2] pick', e); } return r; }; }
  { const _xd = exDaily; exDaily = function (g, N, S, day, md, out) { const r = _xd.apply(this, arguments); try { if (S && N && N.L) daily(g, N, S, md, out); } catch (e) { console.error('[intl2] daily', e); } return r; }; }
  // ---- 操作（画面とヘッドレスの両方から使う） ----
  function nextEvents(N) {
    const S = N.S, y = num(S && S.y), md = num(S && S.curMd), L = [], K = intlStore(N), done = (yy, k) => (N.IH || []).some(e => e.y === yy && e.kind === k);
    for (let yy = y; yy <= y + 4; yy++) { for (const k of mainOf(yy)) if (!done(yy, k) && (yy > y || md <= EV_MD[k])) L.push({ y: yy, kind: k, md: EV_MD[k], key: `${yy}:${k}` });
      for (const e of kyokaPlan(yy)) { const id = `i2ky_${e.md}`; if (yy > y || (md <= e.md && !(S.ev && S.ev[id]))) L.push({ y: yy, kind: 'kyoka', md: e.md, key: `${yy}:kyoka${e.md}`, opp: e.opp, n: e.n, own: e.own }); } }
    return L.sort((a, b) => a.y - b.y || a.md - b.md);
  }
  function selFor(N, key) { const K = intlStore(N); return (isObj(K.sel) && K.sel[key]) || null; } // 読むだけ（画面から呼んでもセーブにキーを足さない）
  function aiSelFor(N, key) { const [yy, k0] = key.split(':'), y = num(yy), kind = /^kyoka/.test(k0) ? 'kyoka' : k0; const sq = aiSquad(N, y, kind); return { bats: sq.bats.slice(), sps: sq.sps.slice(), rps: sq.rps.slice(), ord: aiOrder(N, sq), rot: sq.sps.slice(), cl: sq.rps[0] || null }; }
  function setSel(N, key, s) {
    const K = intlStore(N); K.sel = isObj(K.sel) ? K.sel : {};
    const cur = K.sel[key] || aiSelFor(N, key), v = { ...cur, ...s };
    // 打順は名簿の野手の中だけ。先発の順は名簿の先発、抑えは名簿の救援
    if (v.ord && !validOrd(v.ord, v.bats)) return { ok: false, why: '打順と守備位置が正しくない（捕手・一塁・二塁・三塁・遊撃・外野3人・指名打者の9人）' };
    v.rot = (v.rot || []).filter(id => v.sps.includes(id)); if (!v.rot.length) v.rot = v.sps.slice();
    if (v.cl && !v.rps.includes(v.cl)) v.cl = v.rps[0] || null;
    K.sel[key] = v; return { ok: true, sel: v };
  }
  function accept(N, key, yes) {
    const K = intlStore(N), M = (K.mg || {})[key]; if (!M || !M.user) return { ok: false, why: '打診はない' };
    if (M.st !== 'offer') return { ok: false, why: '答えはもう決まっている' };
    if (yes) { M.st = 'accepted'; try { kmLog(N, `${M.y}年 ${kindName(M.kind)}の日本代表監督を引き受けた`); } catch (e) { } return { ok: true, mg: M }; }
    const [y, kind] = key.split(':'); const nm = decide(N, num(y), kind, true); try { kmLog(N, `${M.y}年 ${kindName(M.kind)}の日本代表監督の打診を断った（代わりに${nm.n}）`); } catch (e) { } return { ok: true, mg: nm };
  }
  function setOn(N, v) { intlStore(N).v2 = v ? 'new' : 'old'; return on(N); }
  const api = {
    ver: VER, on: () => on(CUR_N || (typeof window !== 'undefined' && window.__game && window.__game.state.npb)),
    N: () => (typeof window !== 'undefined' && window.__game && window.__game.state && window.__game.state.npb) || CUR_N,
  };
  const pub = { DE_L, oppName, setOff: v => { I2_OFF = v; }, VER, on, setOn, strOf, wbcF, p12F, OLY_F, kyokaPlan, mainOf, kindName, fullTitle, decide, candidates, scoreOf, userSeasons, cpuSeasons, curMgr, userMgr, nextEvents, selFor, aiSelFor, setSel, accept, validOrd, shortI, runMain, runKyoka, daily, EV_MD, NEED };
  if (typeof window !== 'undefined') window.__intl2 = {
    ver: VER, on: () => on(api.N()), setOn: v => setOn(api.N(), v), events: () => nextEvents(api.N()), mg: key => (intlStore(api.N()).mg || {})[key] || null, mgH: () => intlStore(api.N()).mgH || [],
    decide: (y, kind) => decide(api.N(), y, kind), cand: y => candidates(api.N(), y), accept: (key, yes) => accept(api.N(), key, yes),
    sel: key => selFor(api.N(), key), aiSel: key => aiSelFor(api.N(), key), setSel: (key, s) => setSel(api.N(), key, s),
    // 試験用：いま大会を行う（日程を待たずに）。国際大会の記録に残る
    run: (kind, yy, salt) => { const g = window.__game, N = getN(g, true), S0 = N.S, S = yy ? Object.assign(Object.create(S0), { y: yy }) : S0, out = { notes: [], toasts: [], games: [], farm: [] }; CUR_G = g; const e = kind === 'kyoka' ? runKyoka(g, N, S, out, kyokaPlan(num(S.y))[0] || { md: 106, opp: '韓国', n: 2, own: 1 }) : runMain(g, N, S, out, kind, salt); return { e, notes: out.notes }; },
    oppName: (c, y, i) => INTL2.oppName(c, y, i), setOff: (v, k) => { I2_OFF = v; if (k != null) I2_K = k; return [I2_OFF, I2_K]; }, last: () => (api.N().IH || []).slice(-1)[0] || null, kx: () => intlStore(api.N()).kx || [],
  };
  return pub;
})();
