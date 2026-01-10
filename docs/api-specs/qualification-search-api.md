# 資格検索・登録API仕様書

生成日: 2025-12-29
収集元: frontend/src/services/mock/QualificationSearchService.ts
@MOCK_TO_APIマーク数: 2

## エンドポイント一覧

### 1. ブルーランプ資格検索
- **エンドポイント**: `POST /api/bluelamp/search`
- **APIパス定数**: `API_PATHS.BLUELAMP.SEARCH`
- **Request**: `BlueLampSearchRequest`
- **Response**: `BlueLampSearchResponse`
- **説明**: ブルーランプシステムを使用した資格検索
- **処理**: 資格名による部分一致検索、正規化された結果を返却

#### Request/Response
```typescript
// Request
{
  searchQuery: string;
}

// Response
{
  success: boolean;
  qualifications: BlueLampQualification[];
  totalCount: number;
}

// BlueLampQualification
{
  id: string;
  name: string;
  category: string;
  issuer: string;
  validityPeriod?: {
    years: number;
    description: string;
  };
  description?: string;
}
```

### 2. 資格情報登録
- **エンドポイント**: `POST /api/qualifications`
- **APIパス定数**: `API_PATHS.QUALIFICATIONS.CREATE`
- **Request**: `QualificationRegistrationRequest`
- **Response**: `QualificationRegistrationResponse`
- **説明**: 新しい資格情報を登録
- **処理**: 社員プロフィールと資格情報の保存、自動期限計算

#### Request/Response
```typescript
// Request
{
  employeeProfile: {
    employeeId: string;
    name: string;
    company: string;
    department: string;
  };
  qualification: {
    qualificationId: string;
    qualificationName: string;
    obtainedDate: string;
    certificateNumber?: string;
  };
  saveSettings: {
    saveToLocal: boolean;
    deviceType: 'personal' | 'shared';
  };
}

// Response
{
  success: boolean;
  registrationId: string;
  expiryDate?: string;
  nextAction: {
    redirectTo: string;
    message: string;
  };
}
```

## モックサービス参照
```typescript
// 実装時はこのモックサービスの挙動を参考にする
frontend/src/services/mock/QualificationSearchService.ts

// 主要メソッド
- searchQualifications: ブルーランプ検索の実装
- registerQualification: 資格登録の実装
```

## 統合要件
- **ブルーランプ連携**: 外部システム依存、タイムアウト5秒
- **フォールバック**: PostgreSQL全文検索（未実装）
- **キャッシュ**: 検索結果24時間保持
- **エラーハンドリング**: ネットワークエラー・API障害対応
- **セキュリティ**: 入力値サニタイゼーション、個人情報保護

## バックエンド実装時の注意事項
1. **ブルーランプAPI連携**: 非同期処理とタイムアウト制御
2. **データ正規化**: ブルーランプ結果をシステム用データ構造に変換
3. **期限計算**: 資格マスタとの照合による自動計算
4. **保存選択**: 個人端末/共用PCの判定とデータ保存制御