import { test } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('ビジュアル比較用スクリーンショット取得', () => {
  const pageName = 'QualificationList';
  const viewports = [
    { name: 'desktop', width: 1920, height: 1080 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 }
  ];

  viewports.forEach(viewport => {
    test(`HTMLモックアップ - ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const mockupPath = path.resolve(`mockups/${pageName}.html`);
      await page.goto(`file://${mockupPath}`);
      await page.waitForTimeout(1000); // レンダリング待機
      await page.screenshot({
        path: `tests/screenshots/mockups/${pageName}-${viewport.name}.png`,
        fullPage: true
      });
    });

    test(`React実装 - ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(`http://localhost:3387/qualifications`);
      await page.waitForTimeout(1000); // レンダリング待機
      await page.screenshot({
        path: `tests/screenshots/react/${pageName}-${viewport.name}.png`,
        fullPage: true
      });
    });
  });
});