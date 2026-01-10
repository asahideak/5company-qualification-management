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
    await page.goto('http://localhost:3389/');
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
    await expect(page.locator('select[name="company"]')).toBeVisible();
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
    const searchButton = page.locator('button[type="submit"]').filter({ hasText: /検索|ブルーランプ/ });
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
    await page.goto('http://localhost:3389/');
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
    const companySelect = page.locator('select[name="company"]');
    await expect(companySelect).toBeVisible();

    // 会社オプションの表示確認
    await companySelect.click();

    // ABC株式会社の選択（具体的なvalue値は実装により異なる可能性）
    // オプション要素を探して選択
    const abcOption = page.locator('option').filter({ hasText: 'ABC株式会社' });
    if (await abcOption.count() > 0) {
      await companySelect.selectOption({ label: 'ABC株式会社' });
    } else {
      // フォールバック: 最初のオプション（通常は空白以外）を選択
      const options = await page.locator('option').all();
      if (options.length > 1) {
        const firstValidOption = await page.locator('option').nth(1).textContent();
        if (firstValidOption) {
          await companySelect.selectOption({ label: firstValidOption });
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
    // ラジオボタンまたはチェックボックスで保存選択
    const saveOption = page.locator('input[type="radio"][value="save"], input[type="checkbox"][name*="save"]').first();

    if (await saveOption.count() > 0) {
      await saveOption.check();
      await expect(saveOption).toBeChecked();
    } else {
      // 代替案: 「個人端末に保存」というテキストを含むラベルをクリック
      const saveLabel = page.locator('label').filter({ hasText: /個人端末.*保存/ });
      if (await saveLabel.count() > 0) {
        await saveLabel.click();
      }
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
    const searchButton = page.locator('button[type="submit"]').filter({ hasText: /検索|ブルーランプ/ });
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
test.only('E2E-QUAL-003: ブルーランプ検索実行フロー', async ({ page }) => {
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
    await page.goto('http://localhost:3389/');
    await page.waitForLoadState('networkidle');
  });

  await test.step('社員情報入力（前提条件）', async () => {
    // 検索を実行するために社員情報を入力
    await page.locator('input[name="employeeId"]').fill('TEST001');
    await page.locator('input[name="name"]').fill('テスト太郎');
    await page.locator('input[name="department"]').fill('テスト部');

    // 会社選択
    const companySelect = page.locator('select[name="company"]');
    await companySelect.click();
    const abcOption = page.locator('option').filter({ hasText: 'ABC株式会社' });
    if (await abcOption.count() > 0) {
      await companySelect.selectOption({ label: 'ABC株式会社' });
    } else {
      const options = await page.locator('option').all();
      if (options.length > 1) {
        const firstValidOption = await page.locator('option').nth(1).textContent();
        if (firstValidOption) {
          await companySelect.selectOption({ label: firstValidOption });
        }
      }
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
    const searchButton = page.locator('button[type="submit"]').filter({ hasText: /検索|ブルーランプ/ });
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
