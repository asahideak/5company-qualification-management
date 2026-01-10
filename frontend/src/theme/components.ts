import { Components, Theme } from '@mui/material/styles';

/**
 * ビジネスプロフェッショナルテーマ - MUIコンポーネントカスタマイズ
 * モバイルファースト、44px以上のタッチターゲット、信頼感のあるデザイン
 * 5社統合資格管理システム向けのエンタープライズグレード設計
 */

export const businessProfessionalComponents: Components<Omit<Theme, 'components'>> = {
  // MUIの警告を避けるための基本設定
  MuiCssBaseline: {
    styleOverrides: {
      body: {
        // カスタムスクロールバー（モダンな見た目）
        '&::-webkit-scrollbar': {
          width: '8px',
        },
        '&::-webkit-scrollbar-track': {
          backgroundColor: '#f1f1f1',
        },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: '#c1c1c1',
          borderRadius: '4px',
        },
        '&::-webkit-scrollbar-thumb:hover': {
          backgroundColor: '#a8a8a8',
        },
      },
    },
  },

  // ボタンコンポーネント（最重要：44px以上確保）
  MuiButton: {
    styleOverrides: {
      root: {
        // タッチフレンドリー設計
        minHeight: '44px',           // 最小タッチターゲット
        minWidth: '88px',            // 最小幅
        borderRadius: '8px',         // モダンな角丸
        textTransform: 'none',       // 日本語では大文字変換しない
        fontWeight: 600,             // セミボールド
        fontSize: '0.875rem',        // 14px
        padding: '12px 24px',        // 内側余白（タップしやすさ）
        lineHeight: 1.5,
        transition: 'all 0.2s ease-in-out', // スムーズなアニメーション

        // ホバー・フォーカス効果
        '&:hover': {
          transform: 'translateY(-1px)', // 微細な浮き上がり
          boxShadow: '0 4px 12px rgba(21, 101, 192, 0.3)', // 影の強調
        },

        '&:focus': {
          outline: '2px solid rgba(21, 101, 192, 0.5)', // フォーカス表示
          outlineOffset: '2px',
        },

        // モバイル用調整
        '@media (max-width: 480px)': {
          minHeight: '48px',         // モバイルでは更に大きく
          fontSize: '1rem',          // 16px
          padding: '14px 28px',      // より大きなパディング
        },
      },

      // プライマリボタン
      contained: {
        backgroundColor: '#1565C0',  // 深いブルー
        color: '#FFFFFF',
        boxShadow: '0 2px 8px rgba(21, 101, 192, 0.3)',

        '&:hover': {
          backgroundColor: '#0D47A1', // より濃いブルー
          boxShadow: '0 4px 12px rgba(21, 101, 192, 0.4)',
        },

        '&:active': {
          backgroundColor: '#0D47A1',
          transform: 'translateY(0)', // クリック時は元の位置
        },

        '&:disabled': {
          backgroundColor: '#E0E0E0',
          color: '#9E9E9E',
          boxShadow: 'none',
        },
      },

      // アウトラインボタン
      outlined: {
        borderColor: '#1565C0',
        color: '#1565C0',
        borderWidth: '2px',          // 太めのボーダー

        '&:hover': {
          borderColor: '#0D47A1',
          backgroundColor: 'rgba(21, 101, 192, 0.08)',
          borderWidth: '2px',
        },

        '&:disabled': {
          borderColor: '#E0E0E0',
          color: '#9E9E9E',
        },
      },

      // テキストボタン
      text: {
        color: '#1565C0',

        '&:hover': {
          backgroundColor: 'rgba(21, 101, 192, 0.08)',
        },
      },
    },
  },

  // フォーム入力（重要：視認性とタッチフレンドリー）
  MuiTextField: {
    styleOverrides: {
      root: {
        '& .MuiOutlinedInput-root': {
          minHeight: '44px',         // タッチターゲット確保
          borderRadius: '8px',       // 統一された角丸
          backgroundColor: '#FAFAFA', // 軽い背景色

          '& fieldset': {
            borderColor: '#E0E0E0',
            borderWidth: '2px',
          },

          '&:hover fieldset': {
            borderColor: '#BDBDBD',
          },

          '&.Mui-focused fieldset': {
            borderColor: '#1565C0',  // フォーカス時はプライマリ色
            borderWidth: '2px',
          },

          '&.Mui-error fieldset': {
            borderColor: '#D32F2F',  // エラー時は赤
          },

          // モバイル用調整
          '@media (max-width: 480px)': {
            minHeight: '48px',       // モバイルでは更に大きく
            fontSize: '1rem',        // 16px（Safariのズーム防止）
          },
        },

        // ラベル調整
        '& .MuiInputLabel-root': {
          fontSize: '0.875rem',
          fontWeight: 500,
          color: '#212121',

          '&.Mui-focused': {
            color: '#1565C0',
          },

          '&.Mui-error': {
            color: '#D32F2F',
          },
        },

        // ヘルパーテキスト
        '& .MuiFormHelperText-root': {
          fontSize: '0.75rem',
          marginTop: '4px',

          '&.Mui-error': {
            color: '#D32F2F',
          },
        },
      },
    },
  },

  // カードコンポーネント（情報の整理）
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: '12px',        // 大きな角丸
        boxShadow: '0 2px 16px rgba(0, 0, 0, 0.08)', // 軽やかな影
        border: '1px solid #F0F0F0', // 薄いボーダー
        backgroundColor: '#FFFFFF',
        transition: 'all 0.3s ease-in-out',

        '&:hover': {
          boxShadow: '0 4px 24px rgba(0, 0, 0, 0.12)', // ホバー時の影強化
          transform: 'translateY(-2px)', // 浮き上がり
        },

        // モバイル用調整
        '@media (max-width: 480px)': {
          borderRadius: '8px',      // モバイルでは少し小さめの角丸
          margin: '8px',            // 画面端からの余白
        },
      },
    },
  },

  // チップコンポーネント（タグ、ステータス表示）
  MuiChip: {
    styleOverrides: {
      root: {
        height: '32px',
        borderRadius: '16px',
        fontSize: '0.75rem',
        fontWeight: 500,

        // モバイルでのタッチしやすさ
        '@media (max-width: 480px)': {
          height: '36px',
          fontSize: '0.8125rem',
        },
      },

      filled: {
        backgroundColor: '#E3F2FD', // 薄いブルー
        color: '#1565C0',

        '&.MuiChip-colorPrimary': {
          backgroundColor: '#1565C0',
          color: '#FFFFFF',
        },

        '&.MuiChip-colorSecondary': {
          backgroundColor: '#F5F5F5',
          color: '#546E7A',
        },
      },
    },
  },

  // アプリバー（ヘッダー）
  MuiAppBar: {
    styleOverrides: {
      root: {
        backgroundColor: '#1565C0',  // プライマリブルー
        boxShadow: '0 2px 8px rgba(21, 101, 192, 0.2)',

        // グラデーション背景（ビジネスプロフェッショナル感）
        background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)',
      },
    },
  },

  // ツールバー（ヘッダー内コンテンツ）
  MuiToolbar: {
    styleOverrides: {
      root: {
        minHeight: '64px',           // 標準の高さ
        padding: '0 24px',           // 適切な余白

        '@media (max-width: 768px)': {
          minHeight: '56px',         // タブレット用
          padding: '0 16px',
        },

        '@media (max-width: 480px)': {
          minHeight: '56px',         // モバイル用
          padding: '0 8px',
        },
      },
    },
  },

  // リスト項目（ナビゲーション等）
  MuiListItemButton: {
    styleOverrides: {
      root: {
        minHeight: '48px',          // タッチターゲット
        borderRadius: '8px',
        margin: '4px 8px',
        transition: 'all 0.2s ease-in-out',

        '&:hover': {
          backgroundColor: 'rgba(21, 101, 192, 0.08)',
        },

        '&.Mui-selected': {
          backgroundColor: 'rgba(21, 101, 192, 0.12)',
          color: '#1565C0',
          fontWeight: 600,

          '&:hover': {
            backgroundColor: 'rgba(21, 101, 192, 0.16)',
          },
        },
      },
    },
  },

  // データテーブル
  MuiTableHead: {
    styleOverrides: {
      root: {
        backgroundColor: '#F8F9FA',  // 軽い背景

        '& .MuiTableCell-head': {
          fontSize: '0.875rem',
          fontWeight: 600,
          color: '#212121',
          padding: '16px',
          borderBottom: '2px solid #E0E0E0',
        },
      },
    },
  },

  MuiTableCell: {
    styleOverrides: {
      root: {
        fontSize: '0.875rem',
        padding: '12px 16px',
        borderBottom: '1px solid #F0F0F0',

        '@media (max-width: 480px)': {
          padding: '8px 12px',      // モバイルでは余白縮小
          fontSize: '0.8125rem',
        },
      },
    },
  },

  // タブコンポーネント
  MuiTab: {
    styleOverrides: {
      root: {
        minHeight: '48px',          // タッチターゲット
        fontSize: '0.875rem',
        fontWeight: 500,
        textTransform: 'none',      // 日本語は大文字変換しない
        color: '#757575',

        '&.Mui-selected': {
          color: '#1565C0',
          fontWeight: 600,
        },

        '@media (max-width: 480px)': {
          fontSize: '0.8125rem',
          minWidth: 'auto',         // モバイルでは最小幅を自動調整
          padding: '12px 8px',
        },
      },
    },
  },

  // スイッチ（ON/OFF切り替え）
  MuiSwitch: {
    styleOverrides: {
      root: {
        width: '58px',
        height: '38px',
        padding: '9px',

        '& .MuiSwitch-switchBase': {
          padding: '9px',

          '&.Mui-checked': {
            color: '#FFFFFF',
            transform: 'translateX(20px)',

            '& + .MuiSwitch-track': {
              backgroundColor: '#1565C0',
              opacity: 1,
            },
          },
        },

        '& .MuiSwitch-thumb': {
          width: '20px',
          height: '20px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
        },

        '& .MuiSwitch-track': {
          borderRadius: '10px',
          backgroundColor: '#E0E0E0',
          opacity: 1,
        },
      },
    },
  },

  // スナックバー（通知）
  MuiSnackbar: {
    styleOverrides: {
      root: {
        '@media (max-width: 480px)': {
          left: '8px',
          right: '8px',
          bottom: '8px',
        },
      },
    },
  },

  // アラート（エラー・警告・成功表示）
  MuiAlert: {
    styleOverrides: {
      root: {
        borderRadius: '8px',
        fontSize: '0.875rem',
        padding: '12px 16px',

        '& .MuiAlert-icon': {
          fontSize: '20px',
        },
      },

      standardError: {
        backgroundColor: '#FFEBEE',
        color: '#C62828',
        border: '1px solid #FFCDD2',
      },

      standardWarning: {
        backgroundColor: '#FFF8E1',
        color: '#E65100',
        border: '1px solid #FFE0B2',
      },

      standardInfo: {
        backgroundColor: '#E3F2FD',
        color: '#1565C0',
        border: '1px solid #BBDEFB',
      },

      standardSuccess: {
        backgroundColor: '#E8F5E8',
        color: '#2E7D32',
        border: '1px solid #C8E6C9',
      },
    },
  },

  // ダイアログ（モーダル）
  MuiDialog: {
    styleOverrides: {
      paper: {
        borderRadius: '12px',
        padding: '8px',

        '@media (max-width: 480px)': {
          margin: '16px',
          width: 'calc(100% - 32px)',
          maxWidth: 'none',
        },
      },
    },
  },

  // メニュー（ドロップダウン）
  MuiMenu: {
    styleOverrides: {
      paper: {
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        border: '1px solid #F0F0F0',
        marginTop: '4px',

        '& .MuiMenuItem-root': {
          minHeight: '40px',
          fontSize: '0.875rem',
          padding: '8px 16px',

          '&:hover': {
            backgroundColor: 'rgba(21, 101, 192, 0.08)',
          },

          '@media (max-width: 480px)': {
            minHeight: '44px',       // モバイルではタッチターゲット確保
            fontSize: '1rem',
          },
        },
      },
    },
  },
} as const;