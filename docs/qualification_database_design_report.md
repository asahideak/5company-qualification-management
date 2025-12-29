# 5社統合資格管理システム データベース設計・管理方法調査報告書

## 1. 資格データ収集・管理方法

### 1.1 国家資格データベースAPI

**政府提供システム（2024年8月開始）**
- 128の国家資格がオンライン・デジタル化対象（マイナポータル対応）
- e-Gov APIカタログから提供される各省庁API
  - 厚生労働省：職業情報外部提供WebAPI（ハローワーク求人情報XML提供）
  - 経済産業省：法人情報API（SPARQL検索）
- 国家資格等情報連携・活用システム（2024年構築）

**利用可能な主要APIサービス**
- マイナンバー連携による資格情報取得
- 医師・歯科医師・薬剤師等の免許情報
- 介護福祉士・社会福祉士等の資格情報
- 情報処理安全確保支援士等のIT関連資格

### 1.2 民間資格情報の収集方法

**建設業界**
- 建設キャリアアップシステム（CCUS）就業履歴データ登録標準API
- 振興基金認定の民間システム連携（20数社申請済）

**IT業界**
- Oracle MASTER DBA等のベンダー資格
- 情報処理技術者試験（IPA提供）
- AWS、Azure、GCP等のクラウド資格（2024年大幅アップデート）

**医療・介護業界**
- 理学療法士・作業療法士・言語聴覚士（2024年11月デジタル化開始）
- 各種医療技術者資格

### 1.3 社内認定資格の管理方法

**管理項目**
- 資格名称、発行機関、有効期限、更新要件
- 社内教育履歴、技能評価結果
- 職位・職務との関連付け

**更新頻度**
- リアルタイム更新：取得・失効・更新時
- 定期バッチ更新：月次・四半期で外部API連携
- 年次更新：資格制度変更、法改正対応

## 2. データベース設計

### 2.1 マルチテナント・アーキテクチャ設計

**採用アプローチ：ハイブリッド型（プール+サイロ）**

```sql
-- 会社マスタ（サイロ型）
CREATE TABLE companies (
    company_id UUID PRIMARY KEY,
    company_code VARCHAR(10) UNIQUE NOT NULL,
    company_name VARCHAR(100) NOT NULL,
    schema_name VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

-- 資格マスタ（プール型・共有）
CREATE TABLE qualification_masters (
    qualification_id UUID PRIMARY KEY,
    qualification_code VARCHAR(50) UNIQUE NOT NULL,
    qualification_name VARCHAR(200) NOT NULL,
    issuer_organization VARCHAR(200) NOT NULL,
    category_id UUID REFERENCES qualification_categories(category_id),
    is_national_qualification BOOLEAN DEFAULT FALSE,
    validity_period_months INT, -- NULL=無期限
    renewal_required BOOLEAN DEFAULT FALSE,
    api_source VARCHAR(100), -- 'gov_api', 'ccus_api', 'manual'
    last_updated TIMESTAMP DEFAULT NOW(),
    version_number INT DEFAULT 1
);

-- 個人資格情報（サイロ型・会社別分離）
CREATE TABLE personal_qualifications (
    personal_qualification_id UUID PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES companies(company_id),
    employee_id VARCHAR(50) NOT NULL,
    qualification_id UUID NOT NULL REFERENCES qualification_masters(qualification_id),
    certificate_number VARCHAR(100),
    acquisition_date DATE NOT NULL,
    expiry_date DATE,
    issuer_organization VARCHAR(200),
    verification_status VARCHAR(20) DEFAULT 'unverified', -- 'verified', 'unverified', 'expired'
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uk_employee_qualification UNIQUE (company_id, employee_id, qualification_id)
);

-- Row Level Security (RLS) 実装
ALTER TABLE personal_qualifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY company_isolation_policy ON personal_qualifications
    FOR ALL TO authenticated_users
    USING (company_id = current_setting('app.current_company_id')::UUID);
```

### 2.2 データ分離・共有方法

**分離対象データ**
- 個人資格情報（完全分離）
- 従業員基本情報（完全分離）
- 社内認定資格（完全分離）
- アクセスログ・監査証跡（完全分離）

**共有対象データ**
- 国家資格マスタ（全社共通）
- 民間資格マスタ（全社共通）
- 資格カテゴリ（全社共通）
- システム設定（全社共通）

### 2.3 権限管理設計

**RBAC（ロールベースアクセス制御）**

```sql
-- ロール定義
CREATE TABLE roles (
    role_id UUID PRIMARY KEY,
    company_id UUID REFERENCES companies(company_id),
    role_name VARCHAR(50) NOT NULL,
    role_description TEXT,
    permissions JSON NOT NULL -- 権限定義JSON
);

-- ユーザー・ロール関連
CREATE TABLE user_roles (
    user_id UUID,
    role_id UUID REFERENCES roles(role_id),
    company_id UUID REFERENCES companies(company_id),
    assigned_date TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id, company_id)
);
```

**権限レベル定義**
1. **システム管理者**：全社データ閲覧・管理
2. **会社管理者**：自社データ全権限
3. **人事管理者**：自社従業員資格情報管理
4. **部門管理者**：所属部門資格情報閲覧
5. **一般ユーザー**：自分の資格情報のみ

## 3. データ同期・更新システム

### 3.1 API連携による自動同期

**政府系API連携**
```python
# 国家資格API連携例
class GovernmentQualificationSyncService:
    def __init__(self):
        self.api_endpoints = {
            'mhlw': 'https://api.mhlw.go.jp/qualifications',
            'meti': 'https://api.meti.go.jp/qualifications',
            'mynumber': 'https://api.mynumber.go.jp/qualifications'
        }

    def sync_national_qualifications(self):
        """国家資格情報の同期"""
        for ministry, endpoint in self.api_endpoints.items():
            try:
                response = self.call_api(endpoint)
                self.update_qualification_master(ministry, response.data)
                self.log_sync_result(ministry, 'success')
            except Exception as e:
                self.log_sync_error(ministry, str(e))
```

**バッチ処理スケジュール**
- 国家資格マスタ：日次同期（AM 2:00）
- 民間資格情報：週次同期（日曜日 AM 3:00）
- 有効期限チェック：日次実行（AM 6:00）
- データ整合性チェック：月次実行（月初 AM 1:00）

### 3.2 資格制度変更対応フロー

**変更検知システム**
1. API応答の差分検出
2. 資格マスタのバージョン管理
3. 影響範囲分析（該当資格保有者数）
4. 自動通知・手動確認プロセス

**既存データ更新プロセス**
```sql
-- 有効期限変更時の更新例
UPDATE personal_qualifications
SET expiry_date = acquisition_date + INTERVAL '36 MONTH',
    updated_at = NOW()
WHERE qualification_id = '資格ID'
  AND expiry_date = acquisition_date + INTERVAL '24 MONTH';
```

### 3.3 データ整合性チェック機能

**チェック項目**
- 有効期限切れ資格の検出
- 重複資格情報の検出
- APIソースとの差分確認
- 必須項目の欠損チェック

## 4. セキュリティ・コンプライアンス

### 4.1 個人情報保護対応（個人情報保護法2024年改正対応）

**技術的安全管理措置**
- データベース暗号化（AES-256）
- 通信暗号化（TLS 1.3）
- アクセス認証（多要素認証）
- API認証（OAuth 2.0 + JWT）

**組織的安全管理措置**
- アクセス権限管理（最小権限原則）
- 定期的権限見直し（四半期）
- セキュリティ監査（年次）
- 従業員教育（年2回）

### 4.2 会社間データアクセス制御

**実装方式**
```python
# コンテキスト設定によるデータ分離
class CompanyContextMiddleware:
    def process_request(self, request):
        company_id = self.extract_company_id(request)
        if company_id:
            # PostgreSQL のRLSコンテキスト設定
            connection.execute(
                "SELECT set_config('app.current_company_id', %s, true)",
                [str(company_id)]
            )
```

**監査ログ設計**
```sql
CREATE TABLE audit_logs (
    log_id UUID PRIMARY KEY,
    company_id UUID REFERENCES companies(company_id),
    user_id UUID NOT NULL,
    action_type VARCHAR(50) NOT NULL, -- 'SELECT', 'INSERT', 'UPDATE', 'DELETE'
    table_name VARCHAR(100) NOT NULL,
    record_id UUID,
    old_values JSON,
    new_values JSON,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT NOW()
);
```

### 4.3 クラウドサービス利用時のコンプライアンス

**委託先管理（個人情報保護法第25条対応）**
- クラウド事業者との適切な委託契約締結
- 定期的な運用状況報告書の受領・確認
- セキュリティ監査の実施
- 外的環境の把握（海外クラウド利用時）

## 5. 運用コスト見積もり

### 5.1 クラウドサービス選定・価格比較（2024年版）

**推奨構成：Microsoft Azure**
- SQL Server利用時にライセンス込みでAWSの約半額
- Azureハイブリッド特典適用可能
- Microsoft 365との連携によるSSO実現

**月額コスト見積もり（5社・従業員5,000名想定）**

| サービス項目 | Azure料金 | AWS料金 | 備考 |
|-------------|-----------|----------|------|
| データベース(SQL Server) | ¥450,000 | ¥900,000 | 3年リザーブド適用 |
| Webアプリケーション | ¥180,000 | ¥200,000 | App Service vs EC2 |
| ストレージ | ¥50,000 | ¥55,000 | Blob vs S3 |
| ネットワーク | ¥30,000 | ¥35,000 | VNet vs VPC |
| 監視・ログ | ¥40,000 | ¥45,000 | Log Analytics vs CloudWatch |
| バックアップ | ¥60,000 | ¥70,000 | Azure Backup vs EBS |
| **月額合計** | **¥810,000** | **¥1,305,000** | **差額：¥495,000/月** |

### 5.2 開発・運用コスト

**初期開発費用**
- システム設計・開発：¥15,000,000
- API連携開発：¥5,000,000
- セキュリティ対策実装：¥3,000,000
- テスト・デプロイ：¥2,000,000
- **初期開発合計：¥25,000,000**

**年間運用費用**
- インフラ運用：¥9,720,000（月額×12）
- 保守・メンテナンス：¥3,600,000
- セキュリティ監査：¥1,200,000
- 法対応・制度変更対応：¥2,400,000
- **年間運用合計：¥16,920,000**

### 5.3 ROI・導入効果

**コスト削減効果**
- 資格管理業務効率化：年間2,400時間削減
- 有効期限管理自動化：年間720時間削減
- 重複作業削除：年間1,440時間削減
- **人件費削減効果：年間約¥14,400,000**

**リスク軽減効果**
- 資格失効リスク軽減：年間約¥5,000,000相当
- コンプライアンス違反防止：年間約¥3,000,000相当

**総合ROI**
- 3年間総投資額：¥75,760,000
- 3年間総効果：¥67,200,000
- **投資回収期間：約3.4年**

## 6. 推奨実装プラン

### 6.1 段階的実装アプローチ

**フェーズ1（6ヶ月）：基盤構築**
- Azure環境構築
- 基本データベース設計・実装
- 認証・認可システム構築
- 1社でのパイロット運用

**フェーズ2（3ヶ月）：API連携**
- 政府系API連携実装
- 民間資格API連携実装
- バッチ処理システム構築

**フェーズ3（3ヶ月）：多社展開**
- 5社統合運用開始
- セキュリティ監査実施
- 運用プロセス確立

### 6.2 技術スタック推奨構成

**バックエンド**
- .NET 8.0 (Azure最適化)
- Entity Framework Core
- Azure SQL Database
- Azure Functions (バッチ処理)

**フロントエンド**
- React 18 + TypeScript
- Material-UI
- PWA対応

**インフラ・DevOps**
- Azure DevOps
- Azure Container Instances
- Azure Application Insights
- Azure Key Vault

### 6.3 成功要因・リスク対策

**成功要因**
1. 段階的な実装による リスク最小化
2. 既存システムとの適切な連携設計
3. ユーザー教育・サポート体制構築
4. 継続的なセキュリティ対策

**主要リスク・対策**
1. **API仕様変更リスク**：抽象化層実装による影響最小化
2. **データ移行リスク**：段階的移行・ロールバック計画策定
3. **セキュリティリスク**：多層防御・定期監査実施
4. **運用コスト超過リスク**：詳細監視・最適化継続実施

---

**総括**
5社統合資格管理システムは、2024年の政府デジタル化推進と個人情報保護法改正を背景に、マルチテナント・アーキテクチャによる安全で効率的なシステム構築が可能です。Azure基盤の採用により初期投資を抑制しつつ、段階的実装により確実な運用開始が期待できます。