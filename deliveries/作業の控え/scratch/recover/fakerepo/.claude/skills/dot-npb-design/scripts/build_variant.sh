#!/bin/bash
# dot-npb-design 版 build_variant.sh：デザインの試作を、もとの build/ と out/ を変えずに別の場所でビルドする。
# もとの道具（作業場所の tools/build_variant.sh）と同じ処理。違いは、場所をすべて引数・環境変数で渡せること。
#
# 使い方：
#   bash build_variant.sh <NAME> <MODDIR> [1]
#     NAME   … 試作の名前（英数字）。出力は $DOTNPB_ROOT/var/<NAME>/out/dot-npb.<NAME>.html
#     MODDIR … 追加のモジュール（tm_<段階>_NN_<小文字英数字>.js）を入れたフォルダ。patches_*.py は入れてはいけない（入っていたら止まる）
#     1      … 付けると、ヘッドレスのエンジンも作る（$DOTNPB_ROOT/var/<NAME>/headless）
# 環境変数（どれも省略できる）：
#   DOTNPB_ROOT    … build/・orig/・headlessNNN/ がある作業の根（省略時は下の既定。この機械の作業場所）
#   DOTNPB_TARGET  … build.py に渡す段階の名前（省略時 O53＝build.py の PHASES の最後。PHASES が増えたら合わせる）
#   DOTNPB_HL_SRC  … ヘッドレスの雛形のフォルダ（省略時 $DOTNPB_ROOT/headless107。engine.js はビルドした HTML から作りなおすので、雛形の engine.js は使わない）
# 注意：
#   - build/ の中身はその時点のもの。build/ が新しくなると、試作の土台も変わる（例：O56v の後に O56x）。
#     比べるときは、同じ時点に「空のフォルダ」で作った版（例 NAME=base）を before にする。
#   - モジュールの名前が tm_<段階>_NN_<小文字英数字>.js に合わないと、build.py は黙って読まない（ビルドは通る）。
#     包む関数を最後に包むには、同じ段階の中で名前の順が最後になるようにする（例 tm_O53_99_zz<名前>.js）。
set -u
ROOT=${DOTNPB_ROOT:-/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad}
TARGET=${DOTNPB_TARGET:-O53}
HLSRC=${DOTNPB_HL_SRC:-$ROOT/headless107}
NAME=${1:-}; MOD=${2:-}; HL=${3:-}
[ -n "$NAME" ] && [ -d "$MOD" ] || { echo "usage: build_variant.sh NAME MODDIR [1]   (env: DOTNPB_ROOT DOTNPB_TARGET DOTNPB_HL_SRC)"; exit 2; }
case "$NAME" in *[!A-Za-z0-9_-]*) echo "NAME は英数字・_・- だけ: $NAME"; exit 2;; esac
[ -f "$ROOT/build/build.py" ] && [ -e "$ROOT/orig" ] || { echo "DOTNPB_ROOT に build/build.py と orig/ が無い: $ROOT"; exit 2; }
MOD=$(cd "$MOD" && pwd); V=$ROOT/var/$NAME
rm -rf "$V/build" "$V/out"; mkdir -p "$V/out"; cp -r "$ROOT/build" "$V/build"; rm -rf "$V/build/__pycache__"; [ -e "$V/orig" ] || ln -s "$ROOT/orig" "$V/orig"
n=0; for f in "$MOD"/tm_*.js; do [ -e "$f" ] || continue
  b=$(basename "$f"); echo "$b" | grep -Eq '^tm_[A-Za-z0-9]+_[0-9][0-9]_[a-z0-9_]+\.js$' || echo "WARNING: 名前の形が build.py の読みこみの形に合わない（読まれない）: $b"
  cp "$f" "$V/build/"; n=$((n+1)); done
for f in "$MOD"/patches_*.py; do [ -e "$f" ] || continue; echo "patch files are not allowed in variants: $f"; exit 3; done
echo "variant $NAME: +$n modules (root=$ROOT target=$TARGET)"
( cd "$V/build" && python3 -I -c "
import os,sys
src=open('build.py').read().replace(\"ROOT = os.path.dirname(HERE)\",\"ROOT = '$V'\")
sys.argv=['build.py','$TARGET']; exec(compile(src,'build.py','exec'),{'__file__':os.path.abspath('build.py'),'__name__':'__main__'})" | tail -2 )
[ -s "$V/out/dot-npb.$TARGET.html" ] || { echo "HTML BUILD FAILED ($NAME)"; exit 1; }
mv "$V/out/dot-npb.$TARGET.html" "$V/out/dot-npb.$NAME.html"; sha256sum "$V/out/dot-npb.$NAME.html"
if [ "$HL" = "1" ]; then
  [ -f "$HLSRC/headless-cli.mjs" ] || { echo "DOTNPB_HL_SRC にヘッドレスが無い: $HLSRC"; exit 1; }
  rm -rf "$V/headless"; cp -r "$HLSRC" "$V/headless"
  ( cd "$V/headless" && timeout 900 node headless-cli.mjs build "$V/out/dot-npb.$NAME.html" | grep sha256 ) || { echo "HEADLESS BUILD FAILED ($NAME)"; exit 1; }
fi
