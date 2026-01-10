import type { Meta, StoryObj } from '@storybook/react'
import { action } from '@storybook/addon-actions'
import { LoginPage } from './LoginPage'

const meta = {
  title: 'Pages/LoginPage',
  component: LoginPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: '5社統合資格管理システムのログインページ。メールアドレスとパスワードでの認証を提供します。'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    onLogin: {
      action: 'login attempted',
      description: 'ログインボタンクリック時のハンドラー関数'
    },
    isLoading: {
      control: 'boolean',
      description: 'ログイン処理中の状態'
    },
    error: {
      control: 'text',
      description: 'エラーメッセージの表示'
    },
    defaultRememberMe: {
      control: 'boolean',
      description: 'ログイン状態保存のデフォルト値'
    }
  },
} satisfies Meta<typeof LoginPage>

export default meta
type Story = StoryObj<typeof meta>

// デフォルト状態
export const Default: Story = {
  args: {
    onLogin: async (employee_id: string, name: string, company: string, department: string, rememberMe: boolean) => {
      action('login-attempted')(employee_id, name, company, department, rememberMe);
      return Promise.resolve();
    },
    isLoading: false,
    error: undefined,
    defaultRememberMe: false
  },
}

// ローディング状態
export const Loading: Story = {
  args: {
    ...Default.args,
    isLoading: true,
  },
}

// エラー状態
export const WithError: Story = {
  args: {
    ...Default.args,
    error: 'メールアドレスまたはパスワードが正しくありません。',
  },
}

// ネットワークエラー
export const NetworkError: Story = {
  args: {
    ...Default.args,
    error: 'ネットワークエラーが発生しました。接続を確認してください。',
  },
}

// 記憶オプションがデフォルトでオンの状態
export const RememberMeEnabled: Story = {
  args: {
    ...Default.args,
    defaultRememberMe: true,
  },
}

// 長いエラーメッセージのテスト
export const LongErrorMessage: Story = {
  args: {
    ...Default.args,
    error: 'アカウントがロックされています。管理者にお問い合わせいただくか、30分後に再度お試しください。複数回のログイン失敗により、セキュリティのためアカウントが一時的にロックされました。',
  },
}

// ローディング中でエラーも表示（通常は起こりえないが、UIテスト用）
export const LoadingWithError: Story = {
  args: {
    ...Default.args,
    isLoading: true,
    error: '前回のログインでエラーが発生しました。',
  },
}