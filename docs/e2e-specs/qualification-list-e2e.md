# 資格一覧ページ E2Eテスト仕様書

生成日: 2025-12-30
対象ページ: `/user/qualifications`
権限レベル: member+/admin

---

## テスト環境

```yaml
URL: http://localhost:3387/user/qualifications
認証: 必須（ProtectedRoute）
テストアカウント:
  管理者:
    email: test@qualification.local
    password: QualTest2025!
    employee_id: ADMIN001
    name: 管理太郎
    company: ABC株式会社
  一般社員:
    email: test@qualification.local
    password: QualTest2025!
    employee_id: USER001
    name: 田中太郎
    company: ABC株式会社
```

---

## 統合テストでカバー済み（E2Eから除外）

- ✅ 認証エラー（401）: backend/tests/integration/qualification/qualification.list.test.ts L327-L347
- ✅ 権限エラー（403）: backend/tests/integration/qualification/qualification.list.test.ts L375-L392, L468-L490
- ✅ バリデーション（400）: backend/tests/integration/qualification/qualification.list.test.ts L301-L325
- ✅ フィルタリング機能API: backend/tests/integration/qualification/qualification.list.test.ts L142-L245
- ✅ ページネーション機能API: backend/tests/integration/qualification/qualification.list.test.ts L247-L299
- ✅ ソート機能API: 各テストケースでsortBy/sortOrderパラメータテスト済み
- ✅ CSV出力機能API: backend/tests/integration/qualification/qualification.list.test.ts L407-L515
- ✅ 権限別データ表示API: backend/tests/integration/qualification/qualification.list.test.ts L114-L140 (一般社員)、L83-L112 (管理者)

---

## E2Eテスト項目一覧（UIフローのみ: 8項目）

| ID | テスト項目 | 期待結果 |
|----|----------|---------|
| E2E-QUAL-001 | ログイン後の資格一覧ページアクセス | ログイン成功後 → `/user/qualifications`にリダイレクト → 「資格一覧・期限管理」タイトル表示 → テーブルコンポーネント表示 |
| E2E-QUAL-002 | 管理者統計ダッシュボード表示確認 | 管理者でログイン → 統計カード4枚表示（総資格数・社員数・期限切迫・今月新規登録）→ 各カードに数値と適切なラベル表示 |
| E2E-QUAL-003 | フィルター・検索UIフロー | 管理者で資格名入力欄に「TOEIC」入力 → 検索ボタンクリック → ローディング表示 → 結果表示 → クリアボタンクリック → 入力欄クリア・全件表示復帰 |
| E2E-QUAL-004 | 会社・ステータスフィルターUIフロー | 管理者で会社セレクトボックス選択「ABC株式会社」 → ステータスセレクトボックス選択「期限切迫」 → フィルター適用表示 → クリアボタンクリック → 「全て」選択状態復帰 |
| E2E-QUAL-005 | テーブルソートUIフロー | 「資格名」ヘッダークリック → ソート矢印(↑)表示・昇順ソート → 再度クリック → ソート矢印(↓)表示・降順ソート → 他カラムクリック → 前カラムの矢印非表示 |
| E2E-QUAL-006 | ページネーションUIフロー | データが複数ページある場合 → ページネーションコンポーネント表示 → 「2」ページクリック → URLパラメータ`page=2`追加 → 表示件数カウンター更新 → 「1」ページクリック → 初期状態復帰 |
| E2E-QUAL-007 | CSV出力ボタンUIフロー | 管理者でCSV出力ボタンクリック → ボタンラベル「エクスポート中...」変化・disabled状態 → 成功後「CSV出力が完了しました」スナックバー表示 → ボタン元状態復帰 |
| E2E-QUAL-008 | 一般社員での制限UI確認 | 一般社員でログイン → フィルター・検索エリア非表示 → CSV出力ボタン非表示 → 統計ダッシュボード非表示 → 権限チップ「一般社員」表示 |

---

## 実行コマンド

```bash
npx playwright test tests/e2e/qualification-list.spec.ts
```

---

## 注意事項

### UI専用テストの重要性
- 本E2EテストはUIインタラクションとビジュアル確認に特化
- バックエンドAPIロジックは統合テストで完全カバー済み
- フィルタリングやソートの**結果正確性**ではなく**UI操作性**を検証

### テスト範囲外
- ❌ レスポンシブ表示確認（目視・Storybook対象）
- ❌ アクセシビリティ確認（axe-core等専用ツール対象）
- ❌ パフォーマンス確認（Lighthouse等専用ツール対象）
- ❌ APIエラーレスポンス処理（統合テストでカバー済み）

### 実際のCSVダウンロード確認は除外
- CSV出力ボタンのUI変化のみ確認
- ファイルダウンロード確認は統合テストでContent-Typeヘッダー検証済み