import { Page, expect, Locator } from '@playwright/test'

/**
 * 共通のE2Eテストヘルパー関数
 */
export class CommonHelper {
  constructor(private page: Page) {}

  /**
   * ページの読み込み完了を待機
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle')
  }

  /**
   * 指定された要素が表示されるまで待機
   */
  async waitForVisible(selector: string, timeout = 10000): Promise<Locator> {
    const element = this.page.locator(selector)
    await expect(element).toBeVisible({ timeout })
    return element
  }

  /**
   * 指定された要素が非表示になるまで待機
   */
  async waitForHidden(selector: string, timeout = 10000): Promise<void> {
    const element = this.page.locator(selector)
    await expect(element).toBeHidden({ timeout })
  }

  /**
   * ローディングスピナーの表示/非表示を確認
   */
  async expectLoadingSpinner(visible: boolean = true): Promise<void> {
    const spinner = this.page.locator('[data-testid="loading-spinner"], .MuiCircularProgress-root, [role="progressbar"]')

    if (visible) {
      await expect(spinner).toBeVisible()
    } else {
      await expect(spinner).toBeHidden()
    }
  }

  /**
   * エラーメッセージの確認
   */
  async expectErrorMessage(message?: string): Promise<void> {
    const errorElement = this.page.locator('[data-testid="error-message"], .MuiAlert-standardError, [role="alert"]')
    await expect(errorElement).toBeVisible()

    if (message) {
      await expect(errorElement).toContainText(message)
    }
  }

  /**
   * 成功メッセージの確認
   */
  async expectSuccessMessage(message?: string): Promise<void> {
    const successElement = this.page.locator('[data-testid="success-message"], .MuiAlert-standardSuccess')
    await expect(successElement).toBeVisible()

    if (message) {
      await expect(successElement).toContainText(message)
    }
  }

  /**
   * フォームフィールドに値を入力
   */
  async fillForm(fields: Record<string, string>): Promise<void> {
    for (const [testId, value] of Object.entries(fields)) {
      const field = this.page.getByTestId(testId)
      await expect(field).toBeVisible()
      await field.fill(value)
    }
  }

  /**
   * モーダルダイアログの確認
   */
  async expectModal(title?: string): Promise<Locator> {
    const modal = this.page.locator('[role="dialog"], .MuiDialog-root')
    await expect(modal).toBeVisible()

    if (title) {
      const modalTitle = modal.locator('[data-testid="modal-title"], .MuiDialogTitle-root')
      await expect(modalTitle).toContainText(title)
    }

    return modal
  }

  /**
   * モーダルダイアログを閉じる
   */
  async closeModal(): Promise<void> {
    const closeButton = this.page.locator('[data-testid="modal-close"], .MuiDialogTitle-root button, [aria-label="close"]')
    await closeButton.click()

    // モーダルが閉じられることを確認
    const modal = this.page.locator('[role="dialog"], .MuiDialog-root')
    await expect(modal).toBeHidden()
  }

  /**
   * テーブルの行数を確認
   */
  async expectTableRowCount(count: number, tableSelector = '[data-testid="data-table"], .MuiTable-root'): Promise<void> {
    const rows = this.page.locator(`${tableSelector} tbody tr`)
    await expect(rows).toHaveCount(count)
  }

  /**
   * ページネーションの確認
   */
  async expectPagination(currentPage: number, totalPages?: number): Promise<void> {
    const pagination = this.page.locator('[data-testid="pagination"], .MuiPagination-root')
    await expect(pagination).toBeVisible()

    // 現在のページが選択されていることを確認
    const currentPageButton = pagination.locator(`button[aria-label="page ${currentPage}"], button[aria-current="true"]`)
    await expect(currentPageButton).toBeVisible()

    if (totalPages) {
      // 総ページ数の確認
      const lastPageButton = pagination.locator(`button[aria-label="page ${totalPages}"]`)
      await expect(lastPageButton).toBeVisible()
    }
  }

  /**
   * 検索フィールドでの検索実行
   */
  async performSearch(query: string, searchFieldTestId = 'search-input'): Promise<void> {
    const searchField = this.page.getByTestId(searchFieldTestId)
    await expect(searchField).toBeVisible()

    // 既存の値をクリア
    await searchField.clear()

    // 検索クエリを入力
    await searchField.fill(query)

    // Enterキーまたは検索ボタンで検索実行
    const searchButton = this.page.getByTestId('search-button')
    if (await searchButton.isVisible()) {
      await searchButton.click()
    } else {
      await searchField.press('Enter')
    }

    // 検索結果の読み込み完了を待機
    await this.waitForPageLoad()
  }

  /**
   * ブレッドクラムナビゲーションの確認
   */
  async expectBreadcrumb(expectedPath: string[]): Promise<void> {
    const breadcrumb = this.page.locator('[data-testid="breadcrumb"], .MuiBreadcrumbs-root')
    await expect(breadcrumb).toBeVisible()

    for (let i = 0; i < expectedPath.length; i++) {
      const breadcrumbItem = breadcrumb.locator('a, span').nth(i)
      await expect(breadcrumbItem).toContainText(expectedPath[i])
    }
  }

  /**
   * サイドバーメニューの確認
   */
  async expectSidebarMenu(menuItems: string[]): Promise<void> {
    const sidebar = this.page.locator('[data-testid="sidebar"], .MuiDrawer-root')
    await expect(sidebar).toBeVisible()

    for (const item of menuItems) {
      const menuItem = sidebar.locator(`[data-testid="menu-${item.toLowerCase()}"], a, button`).filter({ hasText: item })
      await expect(menuItem).toBeVisible()
    }
  }

  /**
   * レスポンシブデザインのテスト（モバイル表示）
   */
  async testMobileView(): Promise<void> {
    await this.page.setViewportSize({ width: 375, height: 667 })

    // モバイルメニューボタンが表示されることを確認
    const mobileMenuButton = this.page.locator('[data-testid="mobile-menu-button"], [aria-label="menu"]')
    await expect(mobileMenuButton).toBeVisible()
  }

  /**
   * レスポンシブデザインのテスト（デスクトップ表示）
   */
  async testDesktopView(): Promise<void> {
    await this.page.setViewportSize({ width: 1920, height: 1080 })

    // デスクトップサイドバーが表示されることを確認
    const desktopSidebar = this.page.locator('[data-testid="desktop-sidebar"]')
    await expect(desktopSidebar).toBeVisible()
  }

  /**
   * スクリーンショットを撮影（デバッグ用）
   */
  async takeScreenshot(name: string): Promise<void> {
    await this.page.screenshot({
      path: `tests/screenshots/${name}-${Date.now()}.png`,
      fullPage: true
    })
  }
}