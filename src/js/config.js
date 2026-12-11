/**
 * 配布ごとに差し替える設定。ここ1か所を書き換えれば全体に反映される。
 */
export const CONFIG = {
  /** アプリ表示名 */
  appName: 'LOG-RA',

  /** Service Worker のキャッシュ世代。アプリを更新したら必ず上げる */
  cacheVersion: 'terra-kennsyuu-v38',

  /** お問い合わせ・要望の宛先（法務ページにも載っている公開の窓口） */
  supportEmail: 'support@terra-tx-jp.com',

  /** 見た目・操作感の調整値 */
  ui: {
    /** 径級カードを押したあと、濃い色のままでいる時間（ミリ秒）。光る・震える・鳴るに加える4つ目の合図 */
    recentMs: 700,
  },

  /** 機能の初期値（メニューで利用者が切り替えられる） */
  features: {
    /**
     * 1台に複数の材（樹種・長さ・現場がちがうもの）を積む「便」機能。
     * 現場テスト中の画面を変えないよう、初期はオフ。メニューの「複数の材を積む」でオンにする。
     */
    lotsDefault: false,
  },

  /**
   * 声のサンプルの提供ページ（/voice-sample/）への入り口を、メニューに出すか。
   * ページ自体は、URL を知っていれば開ける（検索には出ない）。協力を広く募るときに true にする。
   * その前に、同意文（locales/voice-sample.js）を各言語のネイティブに確認してもらい、プライバシーポリシーの専門家確認も済ませること。
   */
  voiceSample: { menuLink: false },

  /**
   * 音声データを収集するか（将来のオフライン音声認識モデル訓練用）。
   * CLAUDE.mdのロードマップどおり、初版では収集しないため false。
   * false の間は、収集していないものについて同意を求めないよう
   * メニューの同意チェックボックス自体を表示しない。
   * true にする前に、必ず privacy.html に収集内容と利用目的を明記すること。
   */
  voiceDataCollection: false,

  /**
   * Stripe（年額サブスクリプション）
   * 決済プラットフォームは国内向けTERRAアプリ共通でStripeに統一している。
   * テスト用のURLと本番用のURLは別物なので、本番公開時に差し替えること。
   */
  stripe: {
    /** 購入ページ（Stripe Payment Link）。通常の料金（2027-01-01 から使う）。**2026-12-31 までに、本番の通常価格のリンクを作って入れる**。空の間は、購入ボタンを隠して「準備中」と出す */
    checkoutUrl: '',
    /** 先行価格（先着10社・初年度だけ、全台1台5,000円）の購入ページ。earlyUntil（日本時間）までの申込に使う。
     *  10社で止めるのは Stripe の購入リンクの「支払い回数の上限（10）」。10社に達したら、ここを空にして公開すると、通常価格のリンクに切り替わる。
     *  **このリンクは、全台5,000円の新しい価格のリンクに差し替えること（2026-12-11 の決定）** */
    earlyCheckoutUrl: 'https://buy.stripe.com/bJe28r0eycgdgcn4Vb8IU01',
    earlyUntil: '2026-12-31',
    /** 表示用の価格。特商法表記・Stripeの価格と必ず一致させる（すべて税込） */
    priceLabel: '1台目 年額 9,800円／2台目から 1台ごとに 年額 7,500円（税込）',
    earlyPriceLabel: '先行価格（先着10社）：1台ごとに 年額 5,000円（1台目から・初年度のみ・税込）',
  },

  /**
   * サブスク確認用のサーバーレス関数（同一オリジン）。
   * Stripeのシークレットキーはブラウザに置けないため、ここだけサーバーを通す。
   * 計測・材積計算・保存はすべて端末内で完結し、圏外でも動く。
   */
  api: {
    activate: './api/activate',
    verify: './api/verify',
    portal: './api/portal',
    office: './api/office',
  },

  /** サブスク確認まわりの猶予設定 */
  subscription: {
    /** 初回起動からの試用日数 */
    trialDays: 14,
    /** 最後にオンライン確認できてから、圏外のまま動作を継続できる日数 */
    offlineGraceDays: 30,
    /** オンライン時に再検証する間隔（日） */
    revalidateIntervalDays: 1,
  },

  /** Googleドライブ自動バックアップ（未設定なら機能は自動的に無効表示になる） */
  googleDrive: {
    /** Google Cloud コンソールで発行した OAuth クライアントID */
    clientId: '',
    scope: 'https://www.googleapis.com/auth/drive.file',
    /** バックアップ間隔（時間）。既定は1日1回 */
    intervalHours: 24,
    folderName: 'TERRA検収バックアップ',
  },

  /** 同期リトライの上限（時間）。この間は未同期データを保持し続ける */
  syncRetentionHours: 72,
};
