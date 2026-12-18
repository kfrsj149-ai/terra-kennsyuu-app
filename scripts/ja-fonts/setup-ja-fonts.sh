#!/usr/bin/env bash
# 日本語フォントの準備（TERRA 共通）。決まり：terra-common の rules/日本語フォントのルール（制作物すべて）.md
#
# やること（何度流してもよい）：
#   1. 日本語フォント Noto Sans JP を入れる（無いときだけ取りに行く）
#   2. 中国語・韓国語のフォントを「この環境では使わない」設定にする（消しはしない）
#   3. 漢字が日本語フォントで描かれる状態になったか確かめる。だめなら 0 以外で終わる
#
# 使い方：  bash setup-ja-fonts.sh          （明朝体も要るときは  bash setup-ja-fonts.sh --serif ）
set -euo pipefail

WANT_SERIF=0
[ "${1:-}" = "--serif" ] && WANT_SERIF=1

if ! command -v fc-match >/dev/null 2>&1; then
  echo "[ja-fonts] fontconfig（fc-match）がありません。この環境では設定できません。" >&2
  exit 1
fi

FONT_DIR="${HOME}/.local/share/fonts/terra-ja"
CONF_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/fontconfig/conf.d"
CONF="${CONF_DIR}/99-terra-ja.conf"
mkdir -p "$FONT_DIR" "$CONF_DIR"

# 取りに行く（1つ目がだめなら2つ目）。フォントは Google の Noto Sans JP（OFL ライセンス）
fetch() { # fetch <保存名> <フォルダ名> <ファイル名>
  local out="$FONT_DIR/$1" dir="$2" file="$3" url
  [ -s "$out" ] && return 0
  for url in \
    "https://raw.githubusercontent.com/google/fonts/main/ofl/${dir}/${file}" \
    "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/${dir}/${file}"; do
    if curl -fsSL --retry 3 --retry-delay 2 -m 180 -o "$out.part" "$url" && [ "$(wc -c < "$out.part")" -gt 1000000 ]; then
      mv "$out.part" "$out"; return 0
    fi
    rm -f "$out.part"
  done
  return 1
}

have_family() { fc-list : family | grep -qi "$1"; }

if ! have_family "Noto Sans JP" && ! have_family "Noto Sans CJK JP"; then
  fetch "NotoSansJP-VF.ttf" "notosansjp" "NotoSansJP%5Bwght%5D.ttf" || {
    echo "[ja-fonts] Noto Sans JP を取りに行けませんでした（ネットワーク）。画像・PDF・スクリーンショットは作らないでください。" >&2
    exit 1
  }
fi
if [ "$WANT_SERIF" = 1 ] && ! have_family "Noto Serif JP" && ! have_family "Noto Serif CJK JP"; then
  fetch "NotoSerifJP-VF.ttf" "notoserifjp" "NotoSerifJP%5Bwght%5D.ttf" || echo "[ja-fonts] Noto Serif JP は取れませんでした（明朝体は使えません）。" >&2
fi

# ゴシック体・明朝体として、この環境で使う日本語フォントを決める
if have_family "Noto Sans JP" || [ -s "$FONT_DIR/NotoSansJP-VF.ttf" ]; then SANS="Noto Sans JP"; else SANS="Noto Sans CJK JP"; fi
SERIF="$SANS"
if have_family "Noto Serif JP" || [ -s "$FONT_DIR/NotoSerifJP-VF.ttf" ]; then SERIF="Noto Serif JP"; elif have_family "Noto Serif CJK JP"; then SERIF="Noto Serif CJK JP"; fi

reject() { printf '      <pattern><patelt name="family"><string>%s</string></patelt></pattern>\n' "$1"; }
{
  cat <<'XML'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<!-- TERRA：日本語の字形で描くための設定。setup-ja-fonts.sh が作る。手で直さない -->
<fontconfig>
  <!-- 中国語・韓国語のフォントを、この環境では使わない（漢字がその字形で描かれるのを防ぐ） -->
  <selectfont>
    <rejectfont>
XML
  for f in \
    "WenQuanYi Zen Hei" "WenQuanYi Zen Hei Mono" "WenQuanYi Zen Hei Sharp" "WenQuanYi Micro Hei" "WenQuanYi Micro Hei Mono" "WenQuanYi Bitmap Song" \
    "文泉驿正黑" "文泉驛正黑" "文泉驿等宽正黑" "文泉驛等寬正黑" "文泉驿点阵正黑" "文泉驛點陣正黑" "文泉驿微米黑" "文泉驛微米黑" \
    "Droid Sans Fallback" "AR PL UMing CN" "AR PL UMing TW" "AR PL UMing HK" "AR PL UMing TW MBE" "AR PL UKai CN" "AR PL UKai TW" "AR PL UKai HK" "AR PL UKai TW MBE" \
    "Noto Sans CJK SC" "Noto Sans CJK TC" "Noto Sans CJK HK" "Noto Sans CJK KR" "Noto Serif CJK SC" "Noto Serif CJK TC" "Noto Serif CJK HK" "Noto Serif CJK KR" \
    "Noto Sans Mono CJK SC" "Noto Sans Mono CJK TC" "Noto Sans Mono CJK HK" "Noto Sans Mono CJK KR" \
    "Noto Sans SC" "Noto Sans TC" "Noto Sans HK" "Noto Sans KR" "Noto Serif SC" "Noto Serif TC" "Noto Serif HK" "Noto Serif KR" \
    "Source Han Sans SC" "Source Han Sans TC" "Source Han Sans HC" "Source Han Sans K" "Source Han Sans CN" "Source Han Sans TW" "Source Han Sans HK" "Source Han Sans KR" \
    "Source Han Serif SC" "Source Han Serif TC" "Source Han Serif HC" "Source Han Serif K" "Source Han Serif CN" "Source Han Serif TW" "Source Han Serif HK" "Source Han Serif KR" \
    "Unifont" "Unifont Sample" "Unifont CSUR" "Unifont Upper" \
    "NanumGothic" "NanumMyeongjo" "NanumBarunGothic" "UnDotum" "UnBatang" "Baekmuk Gulim" "Baekmuk Dotum" "Baekmuk Batang"; do
    reject "$f"
  done
  cat <<XML
    </rejectfont>
  </selectfont>

  <!-- フォントの指定が無い・足りないときは、日本語フォントを先頭にする -->
  <match target="pattern">
    <test qual="any" name="family"><string>sans-serif</string></test>
    <edit name="family" mode="prepend" binding="strong"><string>${SANS}</string></edit>
  </match>
  <match target="pattern">
    <test qual="any" name="family"><string>system-ui</string></test>
    <edit name="family" mode="prepend" binding="strong"><string>${SANS}</string></edit>
  </match>
  <match target="pattern">
    <test qual="any" name="family"><string>monospace</string></test>
    <edit name="family" mode="append" binding="strong"><string>${SANS}</string></edit>
  </match>
  <match target="pattern">
    <test qual="any" name="family"><string>serif</string></test>
    <edit name="family" mode="prepend" binding="strong"><string>${SERIF}</string></edit>
  </match>
  <!-- どの指定にも当てはまらないとき（最後のたのみ） -->
  <match target="pattern">
    <edit name="family" mode="append" binding="weak"><string>${SANS}</string></edit>
  </match>
</fontconfig>
XML
} > "$CONF"

fc-cache -f >/dev/null 2>&1 || true

# 確かめる：「直骨令刃海角」を描くフォントが、日本語フォントか
ok=1
for pat in "sans-serif" "serif" "monospace" "system-ui" "sans-serif:lang=ja" "serif:lang=ja" "monospace:lang=ja" "sans-serif:lang=zh-cn"; do
  fam="$(fc-match -f '%{family[0]}' "${pat}:charset=76f4 9aa8 4ee4 5203 6d77 89d2")"
  case "$fam" in
    "Noto Sans JP"|"Noto Serif JP"|"Noto Sans CJK JP"|"Noto Serif CJK JP"|"Noto Sans Mono CJK JP"|IPA*) ;;
    *) ok=0; echo "[ja-fonts] だめ：${pat} の漢字が「${fam}」で描かれます。" >&2 ;;
  esac
done
if fc-list : family | grep -Eqi 'WenQuanYi|文泉|Droid Sans Fallback|AR PL U|CJK (SC|TC|HK|KR)|^Unifont$'; then
  ok=0; echo "[ja-fonts] だめ：中国語・韓国語のフォントが、まだ使える状態です。" >&2
fi
if [ "$ok" = 1 ]; then
  echo "[ja-fonts] OK：漢字は日本語フォント（${SANS}）で描かれます。"
else
  echo "[ja-fonts] 日本語の字形になりません。画像・PDF・スクリーンショットは作らないでください。" >&2
  exit 1
fi
