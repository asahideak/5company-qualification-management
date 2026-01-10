# プロジェクト設定

## 基本設定
```yaml
プロジェクト名: 5社統合資格管理システム
開始日: 2025-12-27
技術スタック:
  frontend: React 18 + TypeScript 5 + MUI v6 + Zustand + Vite 5
  backend: Python + FastAPI
  database: Neon PostgreSQL（段階的拡張）
  infrastructure: Vercel + Google Cloud Run
```

## 開発環境
```yaml
ポート設定:
  # 複数プロジェクト並行開発のため、一般的でないポートを使用
  frontend: 3387
  backend: 8721
  database: 5437

環境変数:
  設定ファイル: .env.local（ルートディレクトリ）
  必須項目:
    - DATABASE_URL
    - BLUELAMP_API_ENDPOINT
    - JWT_SECRET_KEY
```

## テスト認証情報
```yaml
開発用アカウント:
  email: test@qualification.local
  password: QualTest2025!

管理者アカウント:
  employee_id: ADMIN001
  name: 管理太郎
  company: ABC株式会社
  department: 管理本部

一般社員アカウント:
  employee_id: USER001
  name: 田中太郎
  company: ABC株式会社
  department: 東京本社営業部
```

## コーディング規約

### 命名規則
```yaml
ファイル名:
  - コンポーネント: PascalCase.tsx (例: QualificationSearch.tsx)
  - ユーティリティ: camelCase.ts (例: formatDate.ts)
  - 定数: UPPER_SNAKE_CASE.ts (例: API_ENDPOINTS.ts)

変数・関数:
  - 変数: camelCase
  - 関数: camelCase
  - 定数: UPPER_SNAKE_CASE
  - 型/インターフェース: PascalCase
```

### コード品質
```yaml
必須ルール:
  - TypeScript: strictモード有効
  - 未使用の変数/import禁止
  - console.log本番環境禁止
  - エラーハンドリング必須
  - 関数行数: 100行以下（96.7%カバー）
  - ファイル行数: 700行以下（96.9%カバー）
  - 複雑度(McCabe): 10以下
  - 行長: 120文字

フォーマット:
  - インデント: スペース2つ
  - セミコロン: あり
  - クォート: シングル
```

## プロジェクト固有ルール

### APIエンドポイント
```yaml
命名規則:
  - RESTful形式を厳守
  - 複数形を使用 (/qualifications, /employees)
  - ケバブケース使用 (/qualification-search)

主要エンドポイント:
  - POST /api/qualifications/search: ブルーランプ検索
  - POST /api/qualifications: 資格登録
  - GET /api/qualifications: 資格一覧（権限別）
  - GET /api/employees/profile: 社員プロフィール
```

### 型定義
```yaml
配置:
  frontend: src/types/index.ts
  backend: src/types/index.ts

同期ルール:
  - 両ファイルは常に同一内容を保つ
  - 片方を更新したら即座にもう片方も更新
```

### モバイルファースト設計
```yaml
重要原則:
  - QRコード固定アクセス最適化
  - タッチ操作に適したUI
  - 画面幅320px〜対応
  - 通信量最小化（低速回線対応）

必須対応:
  - レスポンシブデザイン
  - タッチフレンドリーなボタンサイズ（44px以上）
  - プログレッシブウェブアプリ対応
```

### ブルーランプ連携
```yaml
統合方針:
  - 資格検索はブルーランプ検索機能を最優先
  - フォールバック: PostgreSQL全文検索
  - レスポンス時間: 3秒以内
  - エラーハンドリング: 必須

API呼び出し:
  - タイムアウト: 5秒
  - リトライ: 最大2回
  - キャッシュ: 検索結果を24時間保持
```

## 🆕 段階的拡張設定
```yaml
# フェーズ別環境設定
フェーズ1（無料枠）:
  max_users: 100
  max_storage: "2.5GB"
  database_instances: 5
  cost_per_month: 0

フェーズ2（低コスト）:
  max_users: 500
  max_storage: "10GB"
  database_instances: 1
  cost_per_month: 7200

フェーズ3（本格運用）:
  max_users: 5000
  max_storage: "100GB"
  database_instances: 1
  cost_per_month: 43500

# 課金選択機能
billing_choice:
  trigger_threshold: 0.9  # 90%使用率で選択画面表示
  force_choice: true      # 従量課金による勝手な課金を禁止
  confirmation_required: true  # 課金開始には明示的確認必須
```

## 🔒 セキュリティ設定
```yaml
# MVP簡易認証
authentication:
  type: "simple_employee_info"
  storage: "browser_local_storage"
  encryption: true
  auto_expire: false  # 自動削除は実装しない

# デバイス別保存
device_detection:
  mobile_save_option: true   # 個人端末：保存選択可能
  shared_pc_protection: true # 共用PC：セッション終了時削除
```

## 🆕 破壊的変更対応（知識カットオフ）
```yaml
WSL2環境ビルドエラー:
  - npm install継続タイムアウト: pnpm/yarn代替使用
  - tsc not found: npx --package typescript tsc使用
  - Vite設定簡素化: import文削除でESM問題回避
```

## 開発メモ
```yaml
重要な設計判断:
  - 30日自動削除は実装しない（ユーザーの要望により）
  - QRコードは固定URL（印刷・掲示用）
  - 従量課金ではなく意図的課金選択制
  - 2ページMVP構成

注意点:
  - ブルーランプ検索の可用性に依存
  - モバイルファーストだがPC利用も考慮
  - 段階的拡張のデータマイグレーション計画必須
```

### 13. E2Eテスト自律実行の絶対原則

**【重要】セッション開始時・compact後の自動判定**

このセクションはE2Eテストオーケストレーターによって自動生成されました。

---

**最初に必ず専門知識を注入してください**

E2Eテスト実行中の場合、以下を実行してから開始してください：

```
inject_knowledge ツールで keyword: "@E2Eテストオーケストレーター"
を実行してから開始してください。（初回必須・compact後も必須）
```

重要：キーワードは "@E2Eテストオーケストレーター"
をそのまま使用してください。変換や推測は不要です。

準備完了です。まず知識注入を実行してから、タスクを開始してください。

---

**E2Eテストオーケストレーター実行中の判定**:
- SCOPE_PROGRESS.mdに「## 📊 E2Eテスト全体進捗」が存在する場合
- または、セッション再開時に前回のメッセージに「E2Eテスト」「オーケストレーター」キーワードがある場合

**セッション開始時・compact後の自動処理**:
1. 上記の判定基準でE2Eテスト実行中と判定
2. inject_knowledge('@E2Eテストオーケストレーター') を必ず実行
3. docs/e2e-best-practices.md の存在確認（なければ初期テンプレート作成）
4. SCOPE_PROGRESS.mdから [ ] テストの続きを自動で特定
5. [x] のテストは絶対にスキップ
6. ユーザー確認不要、完全自律モードで継続
7. ページ選定も自動（未完了ページを上から順に選択）
8. 停止条件：全テスト100%完了のみ

**5回エスカレーション後の処理**:
- チェックリストに [-] マークを付ける
- docs/e2e-test-history/skipped-tests.md に記録
- 次のテストへ自動で進む（停止しない）

**ベストプラクティス自動蓄積**:
- 各テストで成功した方法を docs/e2e-best-practices.md に自動保存
- 後続テストが前のテストの知見を自動活用
- 試行錯誤が減っていく（学習効果）

**重要**:
- この原則はCLAUDE.mdに記載されているため、compact後も自動で適用される
- セッション開始時にこのセクションがない場合、オーケストレーターが自動で追加する