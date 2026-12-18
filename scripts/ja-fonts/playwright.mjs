// 画面を撮るスクリプトは、"playwright" からじかに読まず、必ずここから読む（日本語の字形の見張り付き）
// 正本の決まり：terra-common rules/日本語フォントのルール（制作物すべて）.md、shared-code/ja-fonts/README.md
import { chromium as base } from "playwright";
import { guardChromium } from "./ja-font-guard.mjs";
export const chromium = guardChromium(base);
export { assertJaFonts, assertEnvironment } from "./ja-font-guard.mjs";
