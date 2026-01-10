import { Page, expect } from '@playwright/test'

export interface LoginCredentials {
  email: string
  password: string
  rememberMe?: boolean
}

export interface TestUser {
  name: string
  credentials: LoginCredentials
  role: 'admin' | 'user'
}

/**
 * テスト用ユーザーアカウント
 * CLAUDE.mdの設定に基づく
 */
export const TEST_USERS: Record<string, TestUser> = {
  testUser: {
    name: 'テストユーザー',
    credentials: {
      email: 'test@qualification.local',
      password: 'QualTest2025!',
      rememberMe: false
    },
    role: 'user'
  },
  adminUser: {
    name: '管理太郎',
    credentials: {
      email: 'admin@qualification.local',
      password: 'AdminTest2025!',
      rememberMe: false
    },
    role: 'admin'
  },
  generalUser: {
    name: '田中太郎',
    credentials: {
      email: 'tanaka@qualification.local',
      password: 'UserTest2025!',
      rememberMe: false
    },
    role: 'user'
  }
}

/**
 * ログイン処理のヘルパー関数
 */
export class AuthHelper {
  constructor(private page: Page) {}

  /**
   * ログインページに移動
   */
  async goToLoginPage(): Promise<void> {
    await this.page.goto('/login')
    await expect(this.page.getByTestId('login-email')).toBeVisible()
  }

  /**
   * ログイン実行
   */
  async login(credentials: LoginCredentials): Promise<void> {
    // メールアドレスを入力
    await this.page.getByTestId('login-email').fill(credentials.email)

    // パスワードを入力
    await this.page.getByTestId('login-password').fill(credentials.password)

    // ログイン状態保存のチェックボックス
    if (credentials.rememberMe) {
      await this.page.getByTestId('login-remember').check()
    }

    // ログインボタンをクリック
    await this.page.getByTestId('login-submit').click()
  }

  /**
   * テストユーザーでログイン
   */
  async loginAsTestUser(): Promise<void> {
    await this.goToLoginPage()
    await this.login(TEST_USERS.testUser.credentials)
  }

  /**
   * 管理者ユーザーでログイン
   */
  async loginAsAdmin(): Promise<void> {
    await this.goToLoginPage()
    await this.login(TEST_USERS.adminUser.credentials)
  }

  /**
   * 一般ユーザーでログイン
   */
  async loginAsGeneralUser(): Promise<void> {
    await this.goToLoginPage()
    await this.login(TEST_USERS.generalUser.credentials)
  }

  /**
   * ログイン成功後の画面遷移を確認
   */
  async expectSuccessfulLogin(): Promise<void> {
    // ダッシュボードまたはメインページにリダイレクトされることを確認
    await expect(this.page).toHaveURL(/\/(dashboard|home)/)

    // ヘッダーにユーザー情報が表示されることを確認
    await expect(this.page.locator('[data-testid="user-menu"], [data-testid="header-username"]')).toBeVisible()
  }

  /**
   * ログインエラーの確認
   */
  async expectLoginError(expectedMessage?: string): Promise<void> {
    // エラーアラートが表示されることを確認
    const errorAlert = this.page.locator('[role="alert"], .MuiAlert-root')
    await expect(errorAlert).toBeVisible()

    if (expectedMessage) {
      await expect(errorAlert).toContainText(expectedMessage)
    }
  }

  /**
   * ログアウト実行
   */
  async logout(): Promise<void> {
    // ユーザーメニューを開く
    const userMenu = this.page.getByTestId('user-menu')
    if (await userMenu.isVisible()) {
      await userMenu.click()
    }

    // ログアウトボタンをクリック
    const logoutButton = this.page.getByTestId('logout-button')
    await logoutButton.click()

    // ログインページにリダイレクトされることを確認
    await expect(this.page).toHaveURL(/\/login/)
  }

  /**
   * 認証状態のチェック（ログインが必要なページで使用）
   */
  async expectAuthenticated(): Promise<void> {
    // ログインページにリダイレクトされていないことを確認
    await expect(this.page).not.toHaveURL(/\/login/)

    // 認証が必要なコンテンツが表示されていることを確認
    const authenticatedContent = this.page.locator('[data-testid="authenticated-content"], main, [data-testid="dashboard"]')
    await expect(authenticatedContent).toBeVisible()
  }

  /**
   * 未認証状態のチェック
   */
  async expectUnauthenticated(): Promise<void> {
    // ログインページにリダイレクトされることを確認
    await expect(this.page).toHaveURL(/\/login/)
  }

  /**
   * フォームバリデーションの確認
   */
  async expectValidationError(fieldTestId: string, expectedMessage?: string): Promise<void> {
    const field = this.page.getByTestId(fieldTestId)

    // フィールドがエラー状態であることを確認
    await expect(field).toHaveAttribute('aria-invalid', 'true')

    if (expectedMessage) {
      // ヘルパーテキストにエラーメッセージが表示されていることを確認
      const helperText = this.page.locator(`input[data-testid="${fieldTestId}"] + .MuiFormHelperText-root, [data-testid="${fieldTestId}"] + .MuiFormHelperText-root`)
      await expect(helperText).toContainText(expectedMessage)
    }
  }
}