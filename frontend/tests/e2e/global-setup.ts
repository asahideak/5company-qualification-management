import { chromium, FullConfig } from '@playwright/test'

async function globalSetup(config: FullConfig) {
  // ブラウザインスタンスを起動してアプリケーションが正しく動作するか確認
  const browser = await chromium.launch()
  const page = await browser.newPage()

  try {
    // アプリケーションのベースURLにアクセスして動作確認
    await page.goto(config.projects[0].use?.baseURL || 'http://localhost:3387')
    // ページの読み込み完了を待機
    await page.waitForLoadState('networkidle', { timeout: 30000 })
    // デバッグ用スクリーンショット撮影
    await page.screenshot({ path: 'debug-global-setup.png' })
    // 基本的な要素の存在確認（隠れていても良い）
    await page.locator('#root').waitFor({ timeout: 10000, state: 'attached' })
    console.log('Application is running and accessible')
  } catch (error) {
    console.error('Failed to access application:', error)
    throw error
  } finally {
    await browser.close()
  }
}

export default globalSetup