# ダッシュボード E2Eテスト仕様書

生成日: 2025-12-30
対象ページ: `/dashboard`
権限レベル: member+

---

## テスト環境

```yaml
URL: http://localhost:3387/dashboard
認証: 必須（ProtectedRoute）
テストアカウント:
  email: test@qualification.local
  password: QualTest2025!
```

---

## 統合テストでカバー済み（E2Eから除外）

- ✅ 認証エラー（401）: backend/tests/integration/auth/auth.flow.test.ts
- ✅ 権限エラー（403）: backend/tests/integration/qualification/qualification.list.test.ts
- ✅ バリデーション（400）: backend/tests/integration/qualification/qualification.list.test.ts
- ✅ 統計情報API: backend/tests/integration/qualification/qualification.list.test.ts
- ✅ 資格一覧API: backend/tests/integration/qualification/qualification.list.test.ts
- ✅ CSV出力API: backend/tests/integration/qualification/qualification.list.test.ts

---

## E2Eテスト項目一覧（UIフローのみ: 8項目）

| ID | テスト項目 | 期待結果 |
|----|----------|---------|
| E2E-DASH-001 | ページアクセス・基本表示 | ログイン後→/dashboard→ヘッダー・ユーザー情報・統計カード表示 |
| E2E-DASH-002 | 統計カード表示確認 | 総資格数・有効資格・期限切れ近・目標達成率の4カード表示 |
| E2E-DASH-003 | ユーザー情報表示確認 | アバター・名前・会社・部署・社員IDが正しく表示 |
| E2E-DASH-004 | アクションボタン表示確認 | 資格登録・資格検索・通知設定ボタンが表示される |
| E2E-DASH-005 | 最近のアクティビティ表示 | アクティビティリストが表示され、各項目に資格名・ステータス・日付が含まれる |
| E2E-DASH-006 | 期限切れ予定表示 | 期限切れ予定リストが表示され、各項目に資格名・期限・残り日数が含まれる |
| E2E-DASH-007 | 目標達成率プログレスバー | 目標達成率カードにプログレスバーが表示され、85%の値が反映される |
| E2E-DASH-008 | レスポンシブレイアウト確認 | モバイル表示でカードとボタンが適切にレイアウトされる |

---

## 実行コマンド

```bash
npx playwright test tests/e2e/dashboard.spec.ts
```