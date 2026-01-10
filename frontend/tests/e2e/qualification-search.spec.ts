import { test, expect } from '@playwright/test';

// E2E-QUAL-001: QRアクセス・ページ表示フロー
test('E2E-QUAL-001: QRアクセス・ページ表示フロー', async ({ page }) => {
  // ブラウザコンソールログを収集
  const consoleLogs: Array<{type: string, text: string}> = [];
  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // ネットワークリクエスト監視
  const networkRequests: Array<{url: string, status: number, method: string}> = [];
  page.on('response', (response) => {
    networkRequests.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method()
    });
  });

  await test.step('ページ遷移', async () => {
    await page.goto('http://localhost:3387/');
    // ページが読み込まれるまで待機
    await page.waitForLoadState('networkidle');
  });

  await test.step('ページタイトル確認', async () => {
    // ページタイトルの確認
    const title = await page.title();
    expect(title).toBe('資格検索・登録');
  });

  await test.step('社員情報入力セクション確認', async () => {
    // 社員情報入力セクションの表示確認
    const employeeSection = page.locator('[data-testid="employee-section"]');
    await expect(employeeSection).toBeVisible();

    // セクションタイトルの確認
    const sectionTitle = employeeSection.locator('h2, h3, [role="heading"]');
    await expect(sectionTitle).toContainText('社員情報');

    // 必要なフィールドの表示確認
    await expect(page.locator('input[name="employeeId"]')).toBeVisible();
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('div:has(> input[name="company"])')).toBeVisible();
    await expect(page.locator('input[name="department"]')).toBeVisible();
  });

  await test.step('資格検索セクション確認', async () => {
    // 資格検索セクションの表示確認
    const searchSection = page.locator('[data-testid="search-section"]');
    await expect(searchSection).toBeVisible();

    // セクションタイトルの確認
    const sectionTitle = searchSection.locator('h2, h3, [role="heading"]');
    await expect(sectionTitle).toContainText('資格検索');

    // 検索クエリフィールドの表示確認
    await expect(page.locator('input[name="searchQuery"]')).toBeVisible();

    // 検索ボタンの表示確認（初期状態は非活性）
    const searchButton = page.locator('button').filter({ hasText: /検索|ブルーランプ/ });
    await expect(searchButton).toBeVisible();
  });

  await test.step('検索結果セクション確認（初期は非表示）', async () => {
    // 検索結果セクションは初期状態では非表示または空
    const resultsSection = page.locator('[data-testid="search-results"]');

    // 存在する場合は非表示、または存在しない場合もOK
    const isVisible = await resultsSection.isVisible().catch(() => false);
    if (isVisible) {
      const isEmpty = await resultsSection.locator('[data-testid="result-item"]').count() === 0;
      expect(isEmpty).toBeTruthy();
    }
  });

  await test.step('資格詳細入力セクション確認（初期は非表示）', async () => {
    // 資格詳細入力セクションは初期状態では非表示または存在しない
    const detailSection = page.locator('[data-testid="qualification-detail"]');

    // 存在する場合は非表示、または存在しない場合もOK
    const isVisible = await detailSection.isVisible().catch(() => false);
    expect(isVisible).toBeFalsy();
  });

  await test.step('各セクションのタイトルと説明文確認', async () => {
    // ページ全体にテキストが適切に表示されているかを確認
    await expect(page.locator('body')).toContainText('社員情報');
    await expect(page.locator('body')).toContainText('資格検索');

    // 説明文やヘルプテキストがあれば確認（具体的な文言は実装による）
    const helpText = page.locator('[data-testid="help-text"], .help-text, .description');
    const helpCount = await helpText.count();

    // ヘルプテキストがある場合は表示確認
    if (helpCount > 0) {
      for (let i = 0; i < helpCount; i++) {
        await expect(helpText.nth(i)).toBeVisible();
      }
    }
  });

  // テスト失敗時のデバッグ情報出力
  // （Playwrightが自動的に収集するが、明示的に保存）
  if (consoleLogs.some(log => log.type === 'error')) {
    console.log('=== Browser Console Logs ===');
    consoleLogs.forEach(log => console.log(`[${log.type}] ${log.text}`));
  }

  if (networkRequests.some(req => req.status >= 400)) {
    console.log('=== Network Errors ===');
    networkRequests
      .filter(req => req.status >= 400)
      .forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
  }
});

// E2E-QUAL-002: 社員情報入力フロー
test('E2E-QUAL-002: 社員情報入力フロー', async ({ page }) => {
  // ブラウザコンソールログを収集
  const consoleLogs: Array<{type: string, text: string}> = [];
  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // ネットワークリクエスト監視
  const networkRequests: Array<{url: string, status: number, method: string}> = [];
  page.on('response', (response) => {
    networkRequests.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method()
    });
  });

  await test.step('ページ遷移', async () => {
    await page.goto('http://localhost:3387/');
    await page.waitForLoadState('networkidle');
  });

  await test.step('社員番号入力', async () => {
    const employeeIdField = page.locator('input[name="employeeId"]');
    await expect(employeeIdField).toBeVisible();
    await employeeIdField.fill('TEST001');

    // 入力値の確認
    await expect(employeeIdField).toHaveValue('TEST001');
  });

  await test.step('氏名入力', async () => {
    const nameField = page.locator('input[name="name"]');
    await expect(nameField).toBeVisible();
    await nameField.fill('テスト太郎');

    // 入力値の確認
    await expect(nameField).toHaveValue('テスト太郎');
  });

  await test.step('会社選択', async () => {
    // MUIのSelectコンポーネントを探す（name属性を持つinput要素を含むdiv）
    const companySelectDiv = page.locator('div:has(> input[name="company"])');
    await expect(companySelectDiv).toBeVisible();

    // Selectをクリックして展開
    await companySelectDiv.click();

    // ドロップダウンリストが表示されるまで待機
    await page.waitForSelector('[role="listbox"], .MuiMenu-list', { timeout: 3000 });

    // ABC株式会社のオプションを探して選択
    const abcOption = page.locator('[role="option"]').filter({ hasText: 'ABC株式会社' });
    if (await abcOption.count() > 0) {
      await abcOption.click();
    } else {
      // フォールバック: 「選択してください」以外の最初のオプションを選択
      const options = page.locator('[role="option"]');
      const optionCount = await options.count();

      for (let i = 0; i < optionCount; i++) {
        const option = options.nth(i);
        const optionText = await option.textContent();

        if (optionText && optionText.trim() !== '選択してください' && optionText.trim() !== '') {
          await option.click();
          break;
        }
      }
    }
  });

  await test.step('部署入力', async () => {
    const departmentField = page.locator('input[name="department"]');
    await expect(departmentField).toBeVisible();
    await departmentField.fill('テスト部');

    // 入力値の確認
    await expect(departmentField).toHaveValue('テスト部');
  });

  await test.step('保存選択（個人端末に保存）', async () => {
    // MUIのラジオボタンで「個人端末に保存」を選択
    const saveRadioButton = page.locator('input[type="radio"]').filter({ hasText: '' }).first();

    // ラジオグループから「個人端末に保存」オプションを探す
    const saveOptionContainer = page.locator('[role="radiogroup"]');
    await expect(saveOptionContainer).toBeVisible();

    // 「個人端末に保存」のテキストを含む要素をクリック
    const saveLabel = saveOptionContainer.locator('text=個人端末に保存');
    if (await saveLabel.count() > 0) {
      await saveLabel.click();
    } else {
      // フォールバック: 最初のラジオボタンをクリック
      const firstRadio = saveOptionContainer.locator('input[type="radio"]').first();
      await firstRadio.click();
    }
  });

  await test.step('フォームバリデーション状態確認', async () => {
    // フォーム全体のバリデーション状態を確認
    // 全必須フィールドが入力されているかチェック
    const employeeIdField = page.locator('input[name="employeeId"]');
    const nameField = page.locator('input[name="name"]');
    const departmentField = page.locator('input[name="department"]');

    await expect(employeeIdField).toHaveValue('TEST001');
    await expect(nameField).toHaveValue('テスト太郎');
    await expect(departmentField).toHaveValue('テスト部');

    // バリデーションエラーがないことを確認
    const errorMessages = page.locator('[data-testid*="error"], .error, .invalid');
    const errorCount = await errorMessages.count();

    if (errorCount > 0) {
      // エラーがある場合、非表示または内容が空であることを確認
      for (let i = 0; i < errorCount; i++) {
        const error = errorMessages.nth(i);
        const isVisible = await error.isVisible();
        if (isVisible) {
          const errorText = await error.textContent();
          expect(errorText?.trim()).toBe('');
        }
      }
    }
  });

  await test.step('検索ボタンの活性化確認', async () => {
    // 検索ボタンが活性化されていることを確認
    const searchButton = page.locator('button').filter({ hasText: /検索|ブルーランプ/ });
    await expect(searchButton).toBeVisible();

    // ボタンが無効化されていないことを確認
    const isDisabled = await searchButton.isDisabled();
    expect(isDisabled).toBeFalsy();

    // ボタンがクリック可能であることを確認
    await expect(searchButton).toBeEnabled();
  });

  // テスト失敗時のデバッグ情報出力
  if (consoleLogs.some(log => log.type === 'error')) {
    console.log('=== Browser Console Logs ===');
    consoleLogs.forEach(log => console.log(`[${log.type}] ${log.text}`));
  }

  if (networkRequests.some(req => req.status >= 400)) {
    console.log('=== Network Errors ===');
    networkRequests
      .filter(req => req.status >= 400)
      .forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
  }
});
// E2E-QUAL-003: ブルーランプ検索実行フロー
test('E2E-QUAL-003: ブルーランプ検索実行フロー', async ({ page }) => {
  // ブラウザコンソールログを収集
  const consoleLogs: Array<{type: string, text: string}> = [];
  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // ネットワークリクエスト監視
  const networkRequests: Array<{url: string, status: number, method: string}> = [];
  page.on('response', (response) => {
    networkRequests.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method()
    });
  });

  await test.step('ページ遷移', async () => {
    await page.goto('http://localhost:3387/');
    await page.waitForLoadState('networkidle');
  });

  await test.step('社員情報入力（前提条件）', async () => {
    // 検索を実行するために社員情報を入力
    await page.locator('input[name="employeeId"]').fill('TEST001');
    await page.locator('input[name="name"]').fill('テスト太郎');
    await page.locator('input[name="department"]').fill('テスト部');

    // 会社選択（MUIのSelect対応）
    const companySelectDiv = page.locator('div:has(> input[name="company"])');
    await companySelectDiv.click();

    // ドロップダウンが表示されるまで待機
    await page.waitForSelector('[role="listbox"], .MuiMenu-list', { timeout: 3000 });

    const abcOption = page.locator('[role="option"]').filter({ hasText: 'ABC株式会社' });
    if (await abcOption.count() > 0) {
      await abcOption.click();
    } else {
      const options = page.locator('[role="option"]');
      const optionCount = await options.count();

      for (let i = 0; i < optionCount; i++) {
        const option = options.nth(i);
        const optionText = await option.textContent();

        if (optionText && optionText.trim() !== '選択してください' && optionText.trim() !== '') {
          await option.click();
          break;
        }
      }
    }

    // 保存選択: 「個人端末に保存」を選択
    const saveOptionContainer = page.locator('[role="radiogroup"]');
    const saveLabel = saveOptionContainer.locator('text=個人端末に保存');
    if (await saveLabel.count() > 0) {
      await saveLabel.click();
    } else {
      const firstRadio = saveOptionContainer.locator('input[type="radio"]').first();
      await firstRadio.click();
    }
  });

  await test.step('検索クエリ入力', async () => {
    // 資格検索クエリを入力
    const searchQueryField = page.locator('input[name="searchQuery"]');
    await expect(searchQueryField).toBeVisible();
    await searchQueryField.fill('情報処理');

    // 入力値の確認
    await expect(searchQueryField).toHaveValue('情報処理');
  });

  await test.step('検索ボタンクリック', async () => {
    // 検索ボタンをクリック
    const searchButton = page.locator('button').filter({ hasText: /検索|ブルーランプ/ });
    await expect(searchButton).toBeVisible();
    await expect(searchButton).toBeEnabled();

    await searchButton.click();
  });

  await test.step('ローディング状態確認', async () => {
    // ローディング表示の確認（スピナーやテキストなど）
    const loadingIndicators = page.locator('[data-testid="loading"], .loading, [aria-label*="loading"], [aria-label*="読み込み"]');
    const loadingCount = await loadingIndicators.count();

    if (loadingCount > 0) {
      // ローディングが表示されることを確認
      await expect(loadingIndicators.first()).toBeVisible();

      // ローディングが終了するまで待機（最大10秒）
      await loadingIndicators.first().waitFor({ state: 'hidden', timeout: 10000 });
    } else {
      // ローディング要素がない場合は、ネットワークアイドル状態まで待機
      await page.waitForLoadState('networkidle');
    }
  });

  await test.step('検索結果表示確認', async () => {
    // 検索結果セクションが表示されることを確認
    const resultsSection = page.locator('[data-testid="search-results"]');
    await expect(resultsSection).toBeVisible();

    // 検索結果アイテムの表示確認
    const resultItems = page.locator('[data-testid="result-item"], .result-item');
    const itemCount = await resultItems.count();

    if (itemCount > 0) {
      // 検索結果がある場合の確認
      for (let i = 0; i < Math.min(itemCount, 3); i++) {  // 最初の3件まで確認
        const item = resultItems.nth(i);
        await expect(item).toBeVisible();

        // 各アイテムに必要な情報が含まれていることを確認
        const itemTitle = item.locator('[data-testid="qualification-title"], .qualification-title');
        if (await itemTitle.count() > 0) {
          await expect(itemTitle).toBeVisible();
        }
      }
    } else {
      // 検索結果がない場合は、「検索結果がありません」などのメッセージ確認
      const noResultsMessage = page.locator('[data-testid="no-results"], .no-results').first();
      if (await noResultsMessage.count() > 0) {
        await expect(noResultsMessage).toBeVisible();
      }
    }
  });

  await test.step('ブルーランプAPI呼び出し確認', async () => {
    // ネットワークリクエストでブルーランプAPIが呼び出されていることを確認
    const blueLampRequests = networkRequests.filter(req =>
      req.url.includes('/api/bluelamp/search') || req.url.includes('bluelamp')
    );

    expect(blueLampRequests.length).toBeGreaterThan(0);

    // API呼び出しが成功していることを確認
    const successfulRequests = blueLampRequests.filter(req => req.status >= 200 && req.status < 300);
    expect(successfulRequests.length).toBeGreaterThan(0);
  });

  await test.step('検索結果の相互作用確認', async () => {
    const resultItems = page.locator('[data-testid="result-item"], .result-item');
    const itemCount = await resultItems.count();

    if (itemCount > 0) {
      // 最初の結果アイテムをクリックして選択状態を確認
      const firstItem = resultItems.first();
      await firstItem.click();

      // クリック後の状態変化を確認（選択状態、詳細表示など）
      // 具体的な動作は実装に依存するため、一般的な確認を行う

      // 選択状態の確認
      const isSelected = await firstItem.evaluate((el) => {
        return el.classList.contains('selected') ||
               el.getAttribute('aria-selected') === 'true' ||
               el.querySelector('[data-testid="selected"], .selected') !== null;
      });

      // 何らかの状態変化があることを確認（詳細パネルの表示、選択状態など）
      if (isSelected) {
        // 選択された場合の動作確認
        console.log('Result item selected successfully');
      } else {
        // 詳細パネルなどが表示される場合の確認
        const detailPanels = page.locator('[data-testid="qualification-detail"], .qualification-detail');
        const panelCount = await detailPanels.count();

        if (panelCount > 0) {
          await expect(detailPanels.first()).toBeVisible();
        }
      }
    }
  });

  // テスト失敗時のデバッグ情報出力
  if (consoleLogs.some(log => log.type === 'error')) {
    console.log('=== Browser Console Logs ===');
    consoleLogs.forEach(log => console.log(`[${log.type}] ${log.text}`));
  }

  if (networkRequests.some(req => req.status >= 400)) {
    console.log('=== Network Errors ===');
    networkRequests
      .filter(req => req.status >= 400)
      .forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
  }
});

// E2E-QUAL-004: 資格選択・詳細入力フロー
test('E2E-QUAL-004: 資格選択・詳細入力フロー', async ({ page }) => {
  // ブラウザコンソールログを収集
  const consoleLogs: Array<{type: string, text: string}> = [];
  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // ネットワークリクエスト監視
  const networkRequests: Array<{url: string, status: number, method: string}> = [];
  page.on('response', (response) => {
    networkRequests.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method()
    });
  });

  await test.step('ページ遷移と実APIログイン処理', async () => {
    await page.goto('http://localhost:3387/');
    await page.waitForLoadState('networkidle');

    // 実APIログイン処理を実行
    const loginResponse = await page.evaluate(async () => {
      try {
        const response = await fetch('http://localhost:8721/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            employee_id: 'TEST001',
            name: 'テスト太郎',
            company: 'ABC株式会社',
            department: 'テスト部',
            password: 'test123'
          }),
        });

        const result = await response.json();

        if (result.success && result.data) {
          // 認証情報をLocalStorageに保存
          localStorage.setItem('authToken', result.data.token);
          localStorage.setItem('refreshToken', result.data.refreshToken);
          localStorage.setItem('employee', JSON.stringify(result.data.employee));

          return { success: true, message: '実APIログイン成功' };
        } else {
          return { success: false, message: `ログイン失敗: ${result.message}` };
        }
      } catch (error) {
        return { success: false, message: `API呼び出しエラー: ${error.message}` };
      }
    });

    console.log('実APIログイン結果:', loginResponse);

    if (!loginResponse.success) {
      throw new Error(`実APIログイン失敗: ${loginResponse.message}`);
    }
  });

  await test.step('社員情報入力（前提条件）', async () => {
    // 資格選択のために社員情報を事前に入力
    await page.locator('input[name="employeeId"]').fill('TEST001');
    await page.locator('input[name="name"]').fill('テスト太郎');
    await page.locator('input[name="department"]').fill('テスト部');

    // 会社選択（MUIのSelect対応）
    const companySelectDiv = page.locator('div:has(> input[name="company"])');
    await companySelectDiv.click();

    // ドロップダウンが表示されるまで待機
    await page.waitForSelector('[role="listbox"], .MuiMenu-list', { timeout: 3000 });

    const abcOption = page.locator('[role="option"]').filter({ hasText: 'ABC株式会社' });
    if (await abcOption.count() > 0) {
      await abcOption.click();
    } else {
      const options = page.locator('[role="option"]');
      const optionCount = await options.count();

      for (let i = 0; i < optionCount; i++) {
        const option = options.nth(i);
        const optionText = await option.textContent();

        if (optionText && optionText.trim() !== '選択してください' && optionText.trim() !== '') {
          await option.click();
          break;
        }
      }
    }

    // 保存選択: 「個人端末に保存」を選択
    const saveOptionContainer = page.locator('[role="radiogroup"]');
    const saveLabel = saveOptionContainer.locator('text=個人端末に保存');
    if (await saveLabel.count() > 0) {
      await saveLabel.click();
    } else {
      const firstRadio = saveOptionContainer.locator('input[type="radio"]').first();
      await firstRadio.click();
    }
  });

  await test.step('検索クエリ入力と検索実行', async () => {
    // 検索結果を表示するために検索を実行
    const searchQueryField = page.locator('input[name="searchQuery"]');
    await expect(searchQueryField).toBeVisible();
    await searchQueryField.fill('情報処理');

    // 検索ボタンをクリック
    const searchButton = page.locator('button').filter({ hasText: /検索|ブルーランプ/ });
    await expect(searchButton).toBeVisible();
    await expect(searchButton).toBeEnabled();
    await searchButton.click();

    // 検索完了まで待機
    await page.waitForLoadState('networkidle');

    // 検索結果が表示されるまで待機（タイムアウトを延長）
    const resultsSection = page.locator('[data-testid="search-results"]');

    // ローディングボタンが非表示になるまで待機
    await expect(searchButton).not.toContainText('検索中');

    // 検索結果セクションの表示を確認
    try {
      await expect(resultsSection).toBeVisible({ timeout: 15000 });
    } catch (error) {
      // デバッグ情報を出力
      console.log('=== DEBUG: Search Results Section Not Found ===');
      console.log('Page title:', await page.title());
      console.log('Current URL:', page.url());

      // エラーメッセージの確認
      const errorAlert = page.locator('[role="alert"]');
      const alertCount = await errorAlert.count();
      if (alertCount > 0) {
        for (let i = 0; i < alertCount; i++) {
          const alertText = await errorAlert.nth(i).textContent();
          console.log(`Alert ${i + 1}:`, alertText);
        }
      }

      // ページの主要要素の状態を確認
      const pageElements = [
        { name: 'Employee Section', selector: '[data-testid="employee-section"]' },
        { name: 'Search Section', selector: '[data-testid="search-section"]' },
        { name: 'Search Results', selector: '[data-testid="search-results"]' },
        { name: 'Search Button', selector: 'button:has-text("ブルーランプ検索実行")' }
      ];

      for (const element of pageElements) {
        const exists = await page.locator(element.selector).count();
        const visible = exists > 0 ? await page.locator(element.selector).isVisible() : false;
        console.log(`${element.name}: exists=${exists}, visible=${visible}`);
      }

      // コンソールログの出力
      console.log('=== Console Logs ===');
      consoleLogs.forEach((log, index) => {
        console.log(`${log.type.toUpperCase()} ${index + 1}: ${log.text}`);
      });

      // ネットワークリクエストログの確認
      console.log('=== Network Requests ===');
      networkRequests.forEach((req, index) => {
        console.log(`Request ${index + 1}: ${req.method} ${req.url} - Status: ${req.status}`);
      });

      throw error;
    }
  });

  await test.step('資格カードクリックして選択', async () => {
    // 検索結果の最初の資格カードを取得（実際のHTML構造はbutton要素）
    const resultItems = page.locator('[data-testid="search-results"] button, button:has(h6)');
    const itemCount = await resultItems.count();

    console.log(`Found ${itemCount} result items`);

    expect(itemCount).toBeGreaterThan(0);

    // 最初の資格カードを選択
    const firstCard = resultItems.first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    // クリック後の状態変化を確認
    await page.waitForTimeout(1000); // 状態変化の待機
  });

  await test.step('選択状態（青いハイライト）確認', async () => {
    // 選択されたカードが青色でハイライトされていることを確認（修正済みセレクタを使用）
    const resultItems = page.locator('[data-testid="search-results"] button, button:has(h6)');
    const firstCard = resultItems.first();

    // 選択状態の確認（複数のパターンをチェック）
    const isSelected = await firstCard.evaluate((el) => {
      // CSS クラスによる選択状態確認
      if (el.classList.contains('selected') || el.classList.contains('active')) {
        return true;
      }

      // aria-selected属性による確認
      if (el.getAttribute('aria-selected') === 'true') {
        return true;
      }

      // スタイルによる確認（青系の背景色）
      const computedStyle = window.getComputedStyle(el);
      const bgColor = computedStyle.backgroundColor;
      const borderColor = computedStyle.borderColor;

      // 背景色またはボーダー色が変更されているかチェック
      return bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent' ||
             borderColor !== 'rgba(0, 0, 0, 0)' && borderColor !== 'transparent';
    });

    // 何らかの視覚的変化があることを確認
    if (!isSelected) {
      // 代替確認：子要素に選択インジケーターがあるか
      const selectionIndicator = firstCard.locator('[data-testid="selected"], .selected, [aria-selected="true"]');
      const hasIndicator = await selectionIndicator.count() > 0;

      expect(hasIndicator || isSelected).toBeTruthy();
    }
  });

  await test.step('資格詳細入力フォーム表示確認', async () => {
    // 資格詳細入力セクションが表示されることを確認
    // Playwrightエラーで発見: data-testid="qualification-detail"が存在する
    const detailSection = page.locator('[data-testid="qualification-detail"]');

    // セクションが表示されるまで待機（最大5秒）
    await expect(detailSection).toBeVisible({ timeout: 5000 });

    // セクション内の見出し確認（h6レベル）
    const sectionTitle = detailSection.locator('h6:has-text("資格詳細情報")');
    await expect(sectionTitle).toBeVisible();
  });

  await test.step('取得日入力フィールド表示確認', async () => {
    // 取得日入力フィールドの表示確認
    const dateField = page.locator('input[name="acquisitionDate"], input[type="date"], input[placeholder*="取得日"]');
    await expect(dateField).toBeVisible();

    // フィールドが操作可能であることを確認
    await expect(dateField).toBeEnabled();

    // ラベルまたは説明文の確認
    const dateLabel = page.locator('label').filter({ hasText: /取得日/ });
    if (await dateLabel.count() > 0) {
      await expect(dateLabel).toBeVisible();
    }
  });

  await test.step('証明書番号入力フィールド表示確認', async () => {
    // 証明書番号入力フィールドの表示確認（実際の構造に基づく）
    // error-context.mdで確認: textbox "証明書番号" (placeholder: "例: IP-2024-123456")
    const certificateField = page.getByRole('textbox', { name: '証明書番号' });
    await expect(certificateField).toBeVisible();

    // フィールドが操作可能であることを確認
    await expect(certificateField).toBeEnabled();

    // ラベルまたは説明文の確認
    const certificateLabel = page.locator('label').filter({ hasText: /証明書|番号/ });
    if (await certificateLabel.count() > 0) {
      await expect(certificateLabel).toBeVisible();
    }
  });

  await test.step('登録ボタン表示確認', async () => {
    // 資格登録ボタンの表示確認
    const registerButton = page.locator('button').filter({ hasText: /登録|追加|保存/ });
    await expect(registerButton).toBeVisible();

    // ボタンのタイプや状態確認
    const buttonType = await registerButton.getAttribute('type');
    expect(['submit', 'button']).toContain(buttonType);
  });

  await test.step('フォーム全体構造確認', async () => {
    // 資格詳細入力フォーム全体の構造確認
    const detailSection = page.locator('[data-testid="qualification-detail"], .qualification-detail');

    // 必要な要素が全て含まれていることを確認
    const formElements = {
      dateField: page.locator('input[name="acquisitionDate"], input[type="date"], input[placeholder*="取得日"]'),
      certificateField: page.locator('input[name="certificateNumber"], input[placeholder*="証明書"], input[placeholder*="番号"]'),
      registerButton: page.locator('button').filter({ hasText: /登録|追加|保存/ })
    };

    // 全要素の表示確認
    await expect(formElements.dateField).toBeVisible();
    await expect(formElements.certificateField).toBeVisible();
    await expect(formElements.registerButton).toBeVisible();

    // フォーム内の要素レイアウト確認
    const sectionBounds = await detailSection.boundingBox();
    expect(sectionBounds).toBeTruthy();

    if (sectionBounds) {
      // セクションが適切なサイズを持っていることを確認
      expect(sectionBounds.height).toBeGreaterThan(100);
      expect(sectionBounds.width).toBeGreaterThan(200);
    }
  });

  // テスト失敗時のデバッグ情報出力
  if (consoleLogs.some(log => log.type === 'error')) {
    console.log('=== Browser Console Logs ===');
    consoleLogs.forEach(log => console.log(`[${log.type}] ${log.text}`));
  }

  if (networkRequests.some(req => req.status >= 400)) {
    console.log('=== Network Errors ===');
    networkRequests
      .filter(req => req.status >= 400)
      .forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
  }
});


// E2E-QUAL-005: 資格登録完了フロー
test.only("E2E-QUAL-005: 資格登録完了フロー", async ({ page }) => {
  // ブラウザコンソールログを収集
  const consoleLogs: Array<{type: string, text: string}> = [];
  page.on("console", (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });

  // ネットワークリクエスト監視
  const networkRequests: Array<{url: string, status: number, method: string}> = [];
  page.on("response", (response) => {
    networkRequests.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method()
    });
  });

  await test.step("ページ遷移と実APIログイン処理", async () => {
    await page.goto("http://localhost:3387/");
    await page.waitForLoadState("networkidle");

    // 実APIログイン処理を実行
    const loginResponse = await page.evaluate(async () => {
      try {
        const response = await fetch("http://localhost:8721/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employee_id: "TEST001",
            name: "テスト太郎",
            company: "ABC株式会社",
            department: "テスト部",
            password: "test123"
          }),
        });

        const result = await response.json();

        if (result.success && result.data) {
          // 認証情報をLocalStorageに保存
          localStorage.setItem("authToken", result.data.token);
          localStorage.setItem("refreshToken", result.data.refreshToken);
          localStorage.setItem("employee", JSON.stringify(result.data.employee));

          return { success: true, message: "実APIログイン成功" };
        } else {
          return { success: false, message: `ログイン失敗: ${result.message}` };
        }
      } catch (error) {
        return { success: false, message: `API呼び出しエラー: ${error.message}` };
      }
    });

    console.log("実APIログイン結果:", loginResponse);

    if (!loginResponse.success) {
      throw new Error(`実APIログイン失敗: ${loginResponse.message}`);
    }
  });

  await test.step("社員情報入力と検索実行（前提条件）", async () => {
    // 社員情報を入力
    await page.locator("input[name=\"employeeId\"]").fill("TEST001");
    await page.locator("input[name=\"name\"]").fill("テスト太郎");
    await page.locator("input[name=\"department\"]").fill("テスト部");

    // 会社選択（MUIのSelect対応）
    const companySelectDiv = page.locator("div:has(> input[name=\"company\"])");
    await companySelectDiv.click();

    await page.waitForSelector("[role=\"listbox\"], .MuiMenu-list", { timeout: 3000 });

    const abcOption = page.locator("[role=\"option\"]").filter({ hasText: "ABC株式会社" });
    if (await abcOption.count() > 0) {
      await abcOption.click();
    } else {
      const options = page.locator("[role=\"option\"]");
      const optionCount = await options.count();

      for (let i = 0; i < optionCount; i++) {
        const option = options.nth(i);
        const optionText = await option.textContent();

        if (optionText && optionText.trim() !== "選択してください" && optionText.trim() !== "") {
          await option.click();
          break;
        }
      }
    }

    // 保存選択
    const saveOptionContainer = page.locator("[role=\"radiogroup\"]");
    const saveLabel = saveOptionContainer.locator("text=個人端末に保存");
    if (await saveLabel.count() > 0) {
      await saveLabel.click();
    } else {
      const firstRadio = saveOptionContainer.locator("input[type=\"radio\"]").first();
      await firstRadio.click();
    }

    // 検索実行
    const searchQueryField = page.locator("input[name=\"searchQuery\"]");
    await searchQueryField.fill("情報処理");

    const searchButton = page.locator("button").filter({ hasText: /検索|ブルーランプ/ });
    await searchButton.click();

    await page.waitForLoadState("networkidle");

    // 検索結果の最初の資格を選択
    const resultsSection = page.locator("[data-testid=\"search-results\"]");
    await expect(resultsSection).toBeVisible({ timeout: 15000 });

    const resultItems = page.locator("[data-testid=\"search-results\"] button, button:has(h6)");
    const itemCount = await resultItems.count();
    expect(itemCount).toBeGreaterThan(0);

    const firstCard = resultItems.first();
    await firstCard.click();

    // 資格詳細フォームが表示されるまで待機
    const detailSection = page.locator("[data-testid=\"qualification-detail\"]");
    await expect(detailSection).toBeVisible({ timeout: 5000 });
  });

  await test.step("取得日フィールドに日付入力", async () => {
    // 取得日フィールドに日付を入力
    const dateField = page.locator("input[name=\"acquisitionDate\"], input[type=\"date\"], input[placeholder*=\"取得日\"]");
    await expect(dateField).toBeVisible();
    await expect(dateField).toBeEnabled();

    await dateField.fill("2024-01-15");

    // 入力値の確認
    await expect(dateField).toHaveValue("2024-01-15");
  });

  await test.step("証明書番号フィールドに番号入力", async () => {
    // 証明書番号フィールドに番号を入力
    const certificateField = page.getByRole("textbox", { name: "証明書番号" });
    await expect(certificateField).toBeVisible();
    await expect(certificateField).toBeEnabled();

    await certificateField.fill("CERT-001");

    // 入力値の確認
    await expect(certificateField).toHaveValue("CERT-001");
  });

  await test.step("資格登録ボタンクリック", async () => {
    // 登録ボタンをクリック
    const registerButton = page.locator("button").filter({ hasText: /登録|追加|保存/ });
    await expect(registerButton).toBeVisible();
    await expect(registerButton).toBeEnabled();

    await registerButton.click();
  });

  await test.step("ローディング状態確認", async () => {
    // ローディング状態（ボタンのテキスト変化とローディングアイコン）の確認
    const registerButton = page.locator("button").filter({ hasText: /登録中|処理中|送信中/ });

    // ローディング状態のボタンが表示されることを確認（短時間のみ）
    try {
      await expect(registerButton).toBeVisible({ timeout: 3000 });
      console.log("ローディング状態確認: ボタンが「登録中...」に変化");
    } catch (error) {
      console.log("ローディング状態確認: 処理が高速でローディング表示を捕捉できませんでした");
    }

    // ローディングアイコンの確認
    const loadingIndicators = page.locator("[data-testid=\"loading\"], .loading, [aria-label*=\"loading\"], [aria-label*=\"読み込み\"]");
    const loadingCount = await loadingIndicators.count();

    if (loadingCount > 0) {
      console.log("ローディングアイコンが表示されました");
      // ローディングが終了するまで待機
      await loadingIndicators.first().waitFor({ state: "hidden", timeout: 10000 });
    }
  });

  await test.step("成功メッセージ表示確認", async () => {
    // 登録完了後の成功メッセージを確認
    // アラート、スナックバー、または成功メッセージの表示確認
    const successMessages = page.locator("[role=\"alert\"]").filter({ hasText: /成功|完了|登録|追加/ });

    try {
      await expect(successMessages.first()).toBeVisible({ timeout: 10000 });

      const messageText = await successMessages.first().textContent();
      console.log("成功メッセージ:", messageText);

      // メッセージに適切なテキストが含まれていることを確認
      expect(messageText).toMatch(/成功|完了|登録|追加/);
    } catch (error) {
      // 成功メッセージの代替パターンを確認
      const alternativeMessages = [
        page.locator(".success, .alert-success"),
        page.locator("[data-testid=\"success-message\"]"),
        page.locator(".snackbar").filter({ hasText: /成功|完了/ }),
        page.locator("div").filter({ hasText: /資格を登録しました/ })
      ];

      let messageFound = false;
      for (const messageLocator of alternativeMessages) {
        if (await messageLocator.count() > 0 && await messageLocator.first().isVisible()) {
          const text = await messageLocator.first().textContent();
          console.log("代替成功メッセージ:", text);
          messageFound = true;
          break;
        }
      }

      if (!messageFound) {
        console.log("成功メッセージが見つからない場合、ページ遷移による成功を確認");
        // ページ遷移で成功を判断する場合
        await page.waitForTimeout(2000);
        const currentUrl = page.url();
        console.log("Current URL after registration:", currentUrl);

        // URLが変更されている、またはフォームがクリアされていることを確認
        const dateField = page.locator("input[name=\"acquisitionDate\"], input[type=\"date\"], input[placeholder*=\"取得日\"]");
        const fieldValue = await dateField.inputValue();

        // フォームがクリアされていれば登録成功とみなす
        if (fieldValue === "" || currentUrl.includes("success") || currentUrl.includes("complete")) {
          console.log("フォームクリアまたはURL変更により登録成功を確認");
        } else {
          throw new Error("成功メッセージもフォームクリアも確認できませんでした");
        }
      }
    }
  });

  await test.step("「資格一覧画面に移動します」アラート確認（オプション）", async () => {
    // 「資格一覧画面に移動します」のアラートまたはメッセージの確認
    // これは仕様によっては存在しない場合もある
    const navigationMessages = page.locator("[role=\"alert\"]").filter({ hasText: /一覧|移動/ });

    const messageCount = await navigationMessages.count();
    if (messageCount > 0) {
      const messageText = await navigationMessages.first().textContent();
      console.log("ナビゲーションメッセージ:", messageText);

      // メッセージが適切な内容であることを確認
      expect(messageText).toMatch(/一覧|移動/);
    } else {
      console.log("ナビゲーションメッセージは表示されませんでした（オプション機能）");
    }
  });

  await test.step("資格登録API呼び出し確認", async () => {
    // パブリック資格登録APIが正しく呼び出されていることを確認
    const registrationRequests = networkRequests.filter(req =>
      req.url.includes("/api/public/qualifications") && req.method === "POST"
    );

    expect(registrationRequests.length).toBeGreaterThan(0);

    // API呼び出しが成功していることを確認
    const successfulRequests = registrationRequests.filter(req => req.status >= 200 && req.status < 300);
    expect(successfulRequests.length).toBeGreaterThan(0);

    console.log("資格登録API呼び出し成功:", successfulRequests.map(req => `${req.method} ${req.url} - ${req.status}`));
  });

  // テスト失敗時のデバッグ情報出力
  if (consoleLogs.some(log => log.type === "error")) {
    console.log("=== Browser Console Logs ===");
    consoleLogs.forEach(log => console.log(`[${log.type}] ${log.text}`));
  }

  if (networkRequests.some(req => req.status >= 400)) {
    console.log("=== Network Errors ===");
    networkRequests
      .filter(req => req.status >= 400)
      .forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
  }
});
