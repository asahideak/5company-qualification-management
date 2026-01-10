import type { ThemeOptions } from '@mui/material/styles';

type TypographyOptions = NonNullable<ThemeOptions['typography']>;

/**
 * ビジネスプロフェッショナルテーマ - タイポグラフィ設定
 * モバイルファースト設計、可読性重視、QRコードアクセス最適化
 * 5社統合資格管理システム向けの視認性とプロフェッショナル感を両立
 */

// フォントファミリー（日本語ビジネス環境最適化）
const fontFamily = [
  // ビジネス文書に最適な日本語フォント
  '"Noto Sans JP"',           // Google Fonts（Webフォント）
  '"Hiragino Kaku Gothic ProN"', // macOS標準
  '"Hiragino Sans"',          // macOS新標準
  '"Yu Gothic UI"',           // Windows 10
  '"Meiryo UI"',              // Windows Vista/7/8
  '"BIZ UDPGothic"',          // Windows 11推奨ビジネスフォント

  // 欧文フォント（半角文字・英数字）
  '"Roboto"',                 // MUI標準、国際的認知度高い
  '"Segoe UI"',               // Windows標準
  '"SF Pro Display"',         // Apple標準
  '"Arial"',                  // 汎用フォント

  // フォールバック
  'sans-serif',
].join(',');

export const businessProfessionalTypography: TypographyOptions = {
  // フォント設定
  fontFamily,

  // 基本フォントサイズ（モバイルファースト）
  fontSize: 16,               // 16px（モバイル最適化、視認性確保）
  htmlFontSize: 16,          // ルートフォントサイズ

  // フォントウェイト定義
  fontWeightLight: 300,       // ライト（キャプション等）
  fontWeightRegular: 400,     // 通常テキスト
  fontWeightMedium: 500,      // 中程度（見出し、強調）
  fontWeightBold: 700,        // 太字（重要な見出し）

  // 見出し設定（階層的な情報設計）
  h1: {
    fontFamily,
    fontSize: '2.5rem',        // 40px（大画面時）
    fontWeight: 700,           // 太字
    lineHeight: 1.2,           // 行間（視認性重視）
    letterSpacing: '-0.01562em', // 文字間隔調整
    color: '#212121',          // プライマリテキスト色
    '@media (max-width: 768px)': {
      fontSize: '2rem',        // 32px（タブレット）
    },
    '@media (max-width: 480px)': {
      fontSize: '1.75rem',     // 28px（モバイル）
    },
  },

  h2: {
    fontFamily,
    fontSize: '2rem',          // 32px
    fontWeight: 700,
    lineHeight: 1.25,
    letterSpacing: '-0.00833em',
    color: '#212121',
    '@media (max-width: 768px)': {
      fontSize: '1.75rem',     // 28px
    },
    '@media (max-width: 480px)': {
      fontSize: '1.5rem',      // 24px
    },
  },

  h3: {
    fontFamily,
    fontSize: '1.75rem',       // 28px
    fontWeight: 600,           // セミボールド
    lineHeight: 1.3,
    letterSpacing: '0em',
    color: '#212121',
    '@media (max-width: 768px)': {
      fontSize: '1.5rem',      // 24px
    },
    '@media (max-width: 480px)': {
      fontSize: '1.25rem',     // 20px
    },
  },

  h4: {
    fontFamily,
    fontSize: '1.5rem',        // 24px
    fontWeight: 600,
    lineHeight: 1.35,
    letterSpacing: '0.00735em',
    color: '#212121',
    '@media (max-width: 768px)': {
      fontSize: '1.375rem',    // 22px
    },
    '@media (max-width: 480px)': {
      fontSize: '1.125rem',    // 18px
    },
  },

  h5: {
    fontFamily,
    fontSize: '1.25rem',       // 20px
    fontWeight: 600,
    lineHeight: 1.4,
    letterSpacing: '0em',
    color: '#212121',
    '@media (max-width: 480px)': {
      fontSize: '1.0625rem',   // 17px
    },
  },

  h6: {
    fontFamily,
    fontSize: '1.125rem',      // 18px
    fontWeight: 500,           // ミディアム
    lineHeight: 1.45,
    letterSpacing: '0.0075em',
    color: '#212121',
    '@media (max-width: 480px)': {
      fontSize: '1rem',        // 16px
    },
  },

  // サブタイトル（見出しの補足説明）
  subtitle1: {
    fontFamily,
    fontSize: '1rem',          // 16px
    fontWeight: 500,
    lineHeight: 1.5,
    letterSpacing: '0.00938em',
    color: '#757575',          // セカンダリテキスト色
  },

  subtitle2: {
    fontFamily,
    fontSize: '0.875rem',      // 14px
    fontWeight: 500,
    lineHeight: 1.57,
    letterSpacing: '0.00714em',
    color: '#757575',
  },

  // 本文テキスト（メインコンテンツ）
  body1: {
    fontFamily,
    fontSize: '1rem',          // 16px（モバイル最適サイズ）
    fontWeight: 400,
    lineHeight: 1.6,           // 読みやすさ重視
    letterSpacing: '0.00938em',
    color: '#212121',
    textAlign: 'left' as const, // 日本語は左寄せが基本
  },

  body2: {
    fontFamily,
    fontSize: '0.875rem',      // 14px（補足情報）
    fontWeight: 400,
    lineHeight: 1.65,
    letterSpacing: '0.01071em',
    color: '#757575',
  },

  // ボタンテキスト（タッチフレンドリー）
  button: {
    fontFamily,
    fontSize: '0.875rem',      // 14px
    fontWeight: 600,           // セミボールド（視認性重視）
    lineHeight: 1.75,          // ボタン内での中央配置
    letterSpacing: '0.02857em', // 少し広めの文字間隔
    textTransform: 'none' as const, // 日本語では大文字変換しない
    color: '#FFFFFF',
    '@media (max-width: 480px)': {
      fontSize: '1rem',        // モバイルでは少し大きく（タップしやすさ）
      fontWeight: 500,
    },
  },

  // キャプション（注釈、メタ情報）
  caption: {
    fontFamily,
    fontSize: '0.75rem',       // 12px
    fontWeight: 400,
    lineHeight: 1.66,
    letterSpacing: '0.03333em',
    color: '#757575',
    '@media (max-width: 480px)': {
      fontSize: '0.8125rem',   // 13px（モバイルでは少し大きく）
    },
  },

  // オーバーライン（ラベル、タグ）
  overline: {
    fontFamily,
    fontSize: '0.75rem',       // 12px
    fontWeight: 600,           // 太字でラベル感を演出
    lineHeight: 2.66,
    letterSpacing: '0.08333em', // 広めの間隔
    textTransform: 'uppercase' as const,
    color: '#546E7A',          // セカンダリカラー
  },

  // モバイル特化設定
  mobile: {
    // タッチターゲット最小サイズ（44px以上確保）
    touchTarget: {
      minHeight: '44px',
      minWidth: '44px',
    },

    // モバイル用大きなテキスト
    large: {
      fontSize: '1.125rem',    // 18px
      fontWeight: 500,
      lineHeight: 1.5,
    },

    // 小さなラベル（フォーム等）
    small: {
      fontSize: '0.8125rem',   // 13px
      fontWeight: 400,
      lineHeight: 1.5,
    },
  },

  // ビジネス専用スタイル
  business: {
    // データテーブル
    tableHeader: {
      fontSize: '0.875rem',    // 14px
      fontWeight: 600,
      letterSpacing: '0.01071em',
      color: '#212121',
    },

    tableCell: {
      fontSize: '0.875rem',    // 14px
      fontWeight: 400,
      lineHeight: 1.5,
      color: '#212121',
    },

    // フォームラベル
    formLabel: {
      fontSize: '0.875rem',    // 14px
      fontWeight: 500,
      color: '#212121',
      marginBottom: '8px',
    },

    // エラーメッセージ
    error: {
      fontSize: '0.75rem',     // 12px
      fontWeight: 400,
      color: '#D32F2F',        // エラー色
      marginTop: '4px',
    },
  },
} as const;

/**
 * タイポグラフィユーティリティ型
 */
export type BusinessTypography = typeof businessProfessionalTypography;