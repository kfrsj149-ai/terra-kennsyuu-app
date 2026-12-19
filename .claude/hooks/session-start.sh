#!/bin/bash
# クラウドの作業環境が始まるたびに、日本語フォントを入れて確かめる（terra-common 決定 2026-12-18「日本語の字形は機械で止める」）。
# 作業環境は始まるたびに元に戻り、中国語のフォント（WenQuanYi）が先に入っているため。
# 失敗しても作業は止めない（撮るときに ja-font-guard が止める）。
set -u
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
if bash scripts/ja-fonts/setup-ja-fonts.sh >/tmp/ja-fonts-setup.log 2>&1; then
  echo "[ja-fonts] 日本語フォントの準備 OK（画像・PDF・画面写真を作る前に、念のため npm run fonts）"
else
  echo "[ja-fonts] 日本語フォントの準備に失敗。画像・PDF・画面写真を作る前に npm run fonts をやり直す（/tmp/ja-fonts-setup.log）"
fi
exit 0
