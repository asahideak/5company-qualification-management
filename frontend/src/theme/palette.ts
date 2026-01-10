import { PaletteOptions } from '@mui/material/styles';

/**
 * ビジネスプロフェッショナルテーマ - カラーパレット
 * 信頼性と安定感を重視した深いブルーグラデーションを基調とした配色
 * 5社統合資格管理システム向けのフォーマルなビジネス環境に最適化
 */
export const businessProfessionalPalette: PaletteOptions = {
  // システムカラーモード設定
  mode: 'light',

  // プライマリカラー（深いブルー）- メインCTA、重要な要素
  primary: {
    main: '#1565C0',        // 深いブルー
    light: '#42A5F5',       // ライトブルー（ホバー時）
    dark: '#0D47A1',        // ダークブルー（アクティブ時）
    contrastText: '#FFFFFF',
  },

  // セカンダリカラー（プロフェッショナルグレー）- サブ要素、補助情報
  secondary: {
    main: '#546E7A',        // ビジネスグレー
    light: '#78909C',       // ライトグレー
    dark: '#37474F',        // ダークグレー
    contrastText: '#FFFFFF',
  },

  // エラー（危険な操作、警告）
  error: {
    main: '#D32F2F',        // 赤（削除ボタン等）
    light: '#EF5350',       // ライト赤（警告表示）
    dark: '#C62828',        // ダーク赤（重大エラー）
    contrastText: '#FFFFFF',
  },

  // 警告（注意が必要な操作）
  warning: {
    main: '#F57C00',        // オレンジ（確認が必要な操作）
    light: '#FFB74D',       // ライトオレンジ
    dark: '#E65100',        // ダークオレンジ
    contrastText: '#FFFFFF',
  },

  // 情報（通知、ヒント）
  info: {
    main: '#1976D2',        // インフォブルー（プライマリより少し明るい）
    light: '#64B5F6',       // ライトブルー
    dark: '#1565C0',        // ダークブルー
    contrastText: '#FFFFFF',
  },

  // 成功（完了、承認）
  success: {
    main: '#388E3C',        // 緑（承認、完了）
    light: '#66BB6A',       // ライトグリーン
    dark: '#2E7D32',        // ダークグリーン
    contrastText: '#FFFFFF',
  },

  // 背景色（モバイルファースト設計）
  background: {
    default: '#FAFAFA',     // メイン背景（眼精疲労軽減）
    paper: '#FFFFFF',       // カード・パネル背景
  },

  // 表面色（カード、パネル）
  surface: {
    main: '#FFFFFF',        // カードサーフェス
    variant: '#F5F5F5',     // オルタネートカラー
  },

  // テキストカラー（可読性最優先）
  text: {
    primary: '#212121',     // メインテキスト（高コントラスト）
    secondary: '#757575',   // サブテキスト（説明文等）
    disabled: '#BDBDBD',    // 無効テキスト
  },

  // ディバイダー・ボーダー
  divider: '#E0E0E0',      // 境界線（薄いグレー）

  // カスタムカラー（5社統合管理システム専用）
  action: {
    active: '#1565C0',      // アクティブ状態（プライマリと同じ）
    hover: '#E3F2FD',       // ホバー背景（薄いブルー）
    selected: '#BBDEFB',    // 選択背景（ライトブルー）
    disabled: '#F5F5F5',    // 無効背景
    disabledBackground: '#EEEEEE', // 無効ボタン背景
    focus: 'rgba(21, 101, 192, 0.12)', // フォーカスアウトライン
  },

  // グレーベースカラー（管理画面で多用）
  grey: {
    50: '#FAFAFA',          // 最薄グレー（背景）
    100: '#F5F5F5',         // 薄グレー（カード背景）
    200: '#EEEEEE',         // ライトグレー（ボーダー）
    300: '#E0E0E0',         // グレー（ディバイダー）
    400: '#BDBDBD',         // ミドルグレー（無効テキスト）
    500: '#9E9E9E',         // グレー（アイコン）
    600: '#757575',         // ダークグレー（セカンダリテキスト）
    700: '#616161',         // より濃いグレー
    800: '#424242',         // 濃いグレー
    900: '#212121',         // 最濃グレー（メインテキスト）
  },

  // ブランドカラー（5社統合資格管理システム専用）
  brand: {
    deepBlue: '#0D47A1',     // メインブランドカラー
    businessBlue: '#1565C0',  // ビジネスブルー
    trustBlue: '#1976D2',     // 信頼のブルー
    lightBlue: '#42A5F5',     // アクセントライトブルー
    corporateGrey: '#546E7A', // コーポレートグレー
  },
} as const;

/**
 * ダークモード用パレット（将来の拡張用）
 * 現在は基本的にライトモードを使用
 */
export const businessProfessionalDarkPalette: PaletteOptions = {
  mode: 'dark',

  primary: {
    main: '#42A5F5',        // 暗い背景でも視認性の良いライトブルー
    light: '#64B5F6',
    dark: '#1976D2',
    contrastText: '#000000',
  },

  secondary: {
    main: '#78909C',
    light: '#90A4AE',
    dark: '#546E7A',
    contrastText: '#000000',
  },

  background: {
    default: '#121212',     // ダークメイン背景
    paper: '#1E1E1E',       // ダークカード背景
  },

  text: {
    primary: '#FFFFFF',     // ダークモードメインテキスト
    secondary: '#AAAAAA',   // ダークモードサブテキスト
    disabled: '#666666',
  },
} as const;

/**
 * パレット設定のユーティリティ型
 */
export type BusinessPalette = typeof businessProfessionalPalette;
export type BusinessDarkPalette = typeof businessProfessionalDarkPalette;