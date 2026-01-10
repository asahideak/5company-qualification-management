import { createTheme, ThemeOptions } from '@mui/material/styles';
import { businessProfessionalPalette, businessProfessionalDarkPalette } from './palette';
import { businessProfessionalTypography } from './typography';
import { businessProfessionalComponents } from './components';

/**
 * ビジネスプロフェッショナルテーマ - メインテーマファイル
 * 5社統合資格管理システム向けのエンタープライズグレードMUIテーマ
 *
 * 設計コンセプト:
 * - 信頼性と安定感（深いブルーグラデーション）
 * - モバイルファースト（QRコードアクセス最適化）
 * - タッチフレンドリー（44px以上のボタンサイズ）
 * - レスポンシブデザイン（320px〜対応）
 * - プロフェッショナル感（フォーマルな企業環境）
 */

declare module '@mui/material/styles' {
  interface Palette {
    brand: {
      deepBlue: string;
      businessBlue: string;
      trustBlue: string;
      lightBlue: string;
      corporateGrey: string;
    };
    surface: {
      main: string;
      variant: string;
    };
  }

  interface PaletteOptions {
    brand?: {
      deepBlue?: string;
      businessBlue?: string;
      trustBlue?: string;
      lightBlue?: string;
      corporateGrey?: string;
    };
    surface?: {
      main?: string;
      variant?: string;
    };
  }

  interface TypographyVariants {
    mobile: {
      touchTarget: {
        minHeight: string;
        minWidth: string;
      };
      large: {
        fontSize: string;
        fontWeight: number;
        lineHeight: number;
      };
      small: {
        fontSize: string;
        fontWeight: number;
        lineHeight: number;
      };
    };
    business: {
      tableHeader: {
        fontSize: string;
        fontWeight: number;
        letterSpacing: string;
        color: string;
      };
      tableCell: {
        fontSize: string;
        fontWeight: number;
        lineHeight: number;
        color: string;
      };
      formLabel: {
        fontSize: string;
        fontWeight: number;
        color: string;
        marginBottom: string;
      };
      error: {
        fontSize: string;
        fontWeight: number;
        color: string;
        marginTop: string;
      };
    };
  }

  interface TypographyVariantsOptions {
    mobile?: {
      touchTarget?: {
        minHeight?: string;
        minWidth?: string;
      };
      large?: {
        fontSize?: string;
        fontWeight?: number;
        lineHeight?: number;
      };
      small?: {
        fontSize?: string;
        fontWeight?: number;
        lineHeight?: number;
      };
    };
    business?: {
      tableHeader?: {
        fontSize?: string;
        fontWeight?: number;
        letterSpacing?: string;
        color?: string;
      };
      tableCell?: {
        fontSize?: string;
        fontWeight?: number;
        lineHeight?: number;
        color?: string;
      };
      formLabel?: {
        fontSize?: string;
        fontWeight?: number;
        color?: string;
        marginBottom?: string;
      };
      error?: {
        fontSize?: string;
        fontWeight?: number;
        color?: string;
        marginTop?: string;
      };
    };
  }
}

// テーマのベースオプション
const baseThemeOptions: ThemeOptions = {
  palette: businessProfessionalPalette,
  typography: businessProfessionalTypography,
  components: businessProfessionalComponents,

  // ブレークポイント設定（モバイルファースト）
  breakpoints: {
    values: {
      xs: 0,        // モバイル（縦）
      sm: 480,      // モバイル（横）
      md: 768,      // タブレット
      lg: 1024,     // デスクトップ（小）
      xl: 1440,     // デスクトップ（大）
    },
  },

  // 間隔設定（8pxベース）
  spacing: 8,

  // 影設定（マテリアルデザイン準拠）
  shadows: [
    'none',
    '0px 1px 2px rgba(0, 0, 0, 0.05)',
    '0px 1px 3px rgba(0, 0, 0, 0.08)',
    '0px 2px 4px rgba(0, 0, 0, 0.1)',
    '0px 2px 6px rgba(0, 0, 0, 0.1)',
    '0px 3px 8px rgba(0, 0, 0, 0.12)',
    '0px 3px 10px rgba(0, 0, 0, 0.14)',
    '0px 4px 12px rgba(0, 0, 0, 0.15)',
    '0px 5px 14px rgba(0, 0, 0, 0.16)',
    '0px 5px 16px rgba(0, 0, 0, 0.18)',
    '0px 6px 18px rgba(0, 0, 0, 0.20)',
    '0px 7px 20px rgba(0, 0, 0, 0.22)',
    '0px 8px 22px rgba(0, 0, 0, 0.24)',
    '0px 9px 24px rgba(0, 0, 0, 0.26)',
    '0px 10px 26px rgba(0, 0, 0, 0.28)',
    '0px 11px 28px rgba(0, 0, 0, 0.30)',
    '0px 12px 30px rgba(0, 0, 0, 0.32)',
    '0px 13px 32px rgba(0, 0, 0, 0.34)',
    '0px 14px 34px rgba(0, 0, 0, 0.36)',
    '0px 15px 36px rgba(0, 0, 0, 0.38)',
    '0px 16px 38px rgba(0, 0, 0, 0.40)',
    '0px 17px 40px rgba(0, 0, 0, 0.42)',
    '0px 18px 42px rgba(0, 0, 0, 0.44)',
    '0px 19px 44px rgba(0, 0, 0, 0.46)',
    '0px 20px 46px rgba(0, 0, 0, 0.48)',
  ],

  // 角丸設定
  shape: {
    borderRadius: 8,      // 基本の角丸（8px）
  },

  // z-index設定（レイヤー管理）
  zIndex: {
    mobileStepper: 1000,
    fab: 1050,
    speedDial: 1050,
    appBar: 1100,
    drawer: 1200,
    modal: 1300,
    snackbar: 1400,
    tooltip: 1500,
  },

  // アニメーション設定
  transitions: {
    duration: {
      shortest: 150,
      shorter: 200,
      short: 250,
      standard: 300,
      complex: 375,
      enteringScreen: 225,
      leavingScreen: 195,
    },
    easing: {
      easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
      easeOut: 'cubic-bezier(0.0, 0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
      sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',
    },
  },
};

/**
 * ライトモードテーマ（メインテーマ）
 * 5社統合資格管理システムの標準テーマ
 */
export const businessProfessionalTheme = createTheme(baseThemeOptions);

/**
 * ダークモードテーマ（将来の拡張用）
 * 現在は基本的にライトモードを使用
 */
const darkThemeOptions: ThemeOptions = {
  ...baseThemeOptions,
  palette: businessProfessionalDarkPalette,
};

export const businessProfessionalDarkTheme = createTheme(darkThemeOptions);

/**
 * テーマユーティリティ関数
 */

/**
 * レスポンシブ値を生成するヘルパー
 * @param mobile モバイル用の値
 * @param tablet タブレット用の値
 * @param desktop デスクトップ用の値
 */
export const responsive = <T>(mobile: T, tablet?: T, desktop?: T) => ({
  xs: mobile,
  sm: mobile,
  md: tablet ?? mobile,
  lg: desktop ?? tablet ?? mobile,
  xl: desktop ?? tablet ?? mobile,
});

/**
 * タッチフレンドリーなサイズを計算
 * @param baseSize ベースサイズ（px）
 * @param isMobile モバイルかどうか
 * @returns 44px以上を保証したサイズ
 */
export const touchFriendlySize = (baseSize: number, isMobile = false): number => {
  const minTouchSize = isMobile ? 48 : 44;
  return Math.max(baseSize, minTouchSize);
};

/**
 * ブランドカラーのユーティリティ
 */
export const brandColors = {
  primary: '#1565C0',        // メインブランドカラー
  secondary: '#546E7A',      // セカンダリカラー
  accent: '#42A5F5',         // アクセントカラー
  success: '#388E3C',        // 成功色
  warning: '#F57C00',        // 警告色
  error: '#D32F2F',          // エラー色
  info: '#1976D2',           // 情報色

  // グラデーション
  gradient: {
    primary: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)',
    secondary: 'linear-gradient(135deg, #546E7A 0%, #37474F 100%)',
    light: 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)',
  },
} as const;

/**
 * メディアクエリヘルパー
 */
export const mediaQueries = {
  mobile: '@media (max-width: 479px)',
  tablet: '@media (min-width: 480px) and (max-width: 767px)',
  desktop: '@media (min-width: 768px)',
  mobileAndTablet: '@media (max-width: 767px)',
  tabletAndDesktop: '@media (min-width: 480px)',
} as const;

/**
 * アニメーションヘルパー
 */
export const animations = {
  fadeIn: {
    opacity: 0,
    animation: 'fadeIn 0.3s ease-in-out forwards',
    '@keyframes fadeIn': {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
  },
  slideUp: {
    transform: 'translateY(20px)',
    opacity: 0,
    animation: 'slideUp 0.3s ease-in-out forwards',
    '@keyframes slideUp': {
      from: { transform: 'translateY(20px)', opacity: 0 },
      to: { transform: 'translateY(0)', opacity: 1 },
    },
  },
  buttonHover: {
    transform: 'translateY(-1px)',
    transition: 'all 0.2s ease-in-out',
  },
} as const;

// デフォルトエクスポートはライトモードテーマ
export default businessProfessionalTheme;

/**
 * テーマの使用例:
 *
 * // App.tsx
 * import { ThemeProvider } from '@mui/material/styles';
 * import CssBaseline from '@mui/material/CssBaseline';
 * import theme from './theme';
 *
 * function App() {
 *   return (
 *     <ThemeProvider theme={theme}>
 *       <CssBaseline />
 *       <YourAppComponents />
 *     </ThemeProvider>
 *   );
 * }
 *
 * // コンポーネント内での使用
 * import { useTheme } from '@mui/material/styles';
 * import { brandColors, responsive, touchFriendlySize } from '../theme';
 *
 * const MyComponent = () => {
 *   const theme = useTheme();
 *
 *   const buttonStyle = {
 *     height: touchFriendlySize(40, true), // モバイルでは48px以上
 *     fontSize: responsive('1rem', '0.875rem', '0.875rem'),
 *     background: brandColors.gradient.primary,
 *   };
 * };
 */