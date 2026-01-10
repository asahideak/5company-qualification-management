# 資格一覧・期限管理API仕様書

生成日: 2025-12-29
収集元: frontend/src/services/mock/QualificationListService.ts
@MOCK_TO_APIマーク数: 4
@BACKEND_COMPLEXマーク数: 0

## エンドポイント一覧

### 1. 資格一覧取得（フィルター付き）
- **エンドポイント**: `POST /api/qualifications/list`
- **APIパス定数**: `API_PATHS.QUALIFICATIONS.LIST_WITH_FILTERS`
- **Request**: `QualificationListRequest`
- **Response**: `QualificationListResponse`
- **説明**: 権限別フィルター・検索・ソート機能付き資格一覧を取得

```typescript
// Request
{
  filters: QualificationListFilters;
  pagination: {
    page: number;
    limit: number;
  };
  sort?: {
    field: QualificationSortField;
    order: 'asc' | 'desc';
  };
}

// Response
{
  qualifications: QualificationListItem[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
```

### 2. 統計情報取得（管理者専用）
- **エンドポイント**: `GET /api/qualifications/statistics`
- **APIパス定数**: `API_PATHS.QUALIFICATIONS.STATISTICS`
- **Request**: なし
- **Response**: `QualificationStatistics`
- **説明**: 管理者向け統計ダッシュボード用データを取得

```typescript
// Response
{
  totalQualifications: number;
  totalEmployees: number;
  expiringCount: number;
  newRegistrationsThisMonth: number;
}
```

### 3. CSV出力
- **エンドポイント**: `POST /api/qualifications/export/csv`
- **APIパス定数**: `API_PATHS.QUALIFICATIONS.EXPORT_CSV`
- **Request**: `CSVExportRequest`
- **Response**: `CSVExportResponse`
- **説明**: フィルター条件を反映した資格データをCSV形式で出力

```typescript
// Request
{
  filters: QualificationListFilters;
  includeHeaders: boolean;
}

// Response
{
  filename: string;
  csvData: string;
  downloadUrl: string;
}
```

### 4. 会社一覧取得
- **エンドポイント**: `GET /api/companies`
- **APIパス定数**: `API_PATHS.COMPANIES.LIST`
- **Request**: なし
- **Response**: `CompanyOption[]`
- **説明**: フィルター用の会社オプションを取得

```typescript
// Response
[
  {
    value: string;
    label: string;
  }
]
```

## 権限制御

### アクセス制御
- **一般社員**: 自分の資格のみ表示（userIdフィルター自動適用）
- **管理者**: 全社員の資格表示、統計情報・CSV出力アクセス可能

### フィルター制御
```typescript
// 一般社員の場合（バックエンドで自動適用）
filters.userId = currentUser.id;

// 管理者の場合
// フィルターはリクエスト通りに適用
```

## モックサービス参照
```typescript
// 実装時はこのモックサービスの挙動を参考にする
frontend/src/services/mock/QualificationListService.ts
```

## 関連する他のAPI
- **資格検索・登録API**: `docs/api-specs/qualification-search-api.md`
- **ブルーランプ検索連携**: requirements.md「複合API処理」セクション参照