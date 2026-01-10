import { BlueLampSearchRequest, BlueLampSearchResponse, BlueLampQualification } from '../types';
import logger from '../lib/logger';

export class BlueLampService {
  private readonly baseUrl: string;
  private readonly timeout: number = 5000; // 5 seconds
  private readonly maxRetries: number = 2;
  private readonly cache: Map<string, { data: BlueLampSearchResponse; timestamp: number }> = new Map();
  private readonly cacheExpiryMs: number = 24 * 60 * 60 * 1000; // 24 hours

  constructor() {
    this.baseUrl = process.env.BLUELAMP_API_ENDPOINT || 'http://localhost:8722/mock/bluelamp';
    logger.info('BlueLampService initialized', { baseUrl: this.baseUrl });
  }

  /**
   * ブルーランプAPIで資格検索を実行
   */
  async searchQualifications(request: BlueLampSearchRequest): Promise<BlueLampSearchResponse> {
    try {
      logger.info('BlueLamp search started', { searchQuery: request.searchQuery });

      // キャッシュチェック
      const cachedResult = this.getCachedResult(request.searchQuery);
      if (cachedResult) {
        logger.info('BlueLamp search cache hit', { searchQuery: request.searchQuery });
        return cachedResult;
      }

      // 外部API呼び出し（リトライ機能付き）
      const result = await this.callExternalApiWithRetry(request);

      // 結果をキャッシュに保存
      this.setCachedResult(request.searchQuery, result);

      logger.info('BlueLamp search completed', {
        searchQuery: request.searchQuery,
        resultCount: result.qualifications.length
      });

      return result;
    } catch (error) {
      logger.error('BlueLamp search failed', {
        searchQuery: request.searchQuery,
        error: error instanceof Error ? error.message : String(error)
      });

      // フォールバック検索を試行
      return await this.fallbackSearch(request);
    }
  }

  /**
   * 外部API呼び出し（リトライ機能付き）
   */
  private async callExternalApiWithRetry(request: BlueLampSearchRequest, retryCount: number = 0): Promise<BlueLampSearchResponse> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ query: request.searchQuery }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`BlueLamp API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // レスポンスの正規化
      return this.normalizeResponse(data);
    } catch (error) {
      logger.warn(`BlueLamp API call failed (attempt ${retryCount + 1}/${this.maxRetries + 1})`, {
        error: error instanceof Error ? error.message : String(error)
      });

      if (retryCount < this.maxRetries) {
        // 指数バックオフ（1秒、2秒）
        const delay = Math.pow(2, retryCount) * 1000;
        await this.delay(delay);
        return await this.callExternalApiWithRetry(request, retryCount + 1);
      }

      throw error;
    }
  }

  /**
   * フォールバック検索（ローカル検索）
   */
  private async fallbackSearch(request: BlueLampSearchRequest): Promise<BlueLampSearchResponse> {
    logger.info('Using fallback search', { searchQuery: request.searchQuery });

    try {
      // TODO: PostgreSQL全文検索実装時にここを置き換える
      const fallbackQualifications = await this.getLocalQualifications(request.searchQuery);

      return {
        success: true,
        qualifications: fallbackQualifications,
        totalCount: fallbackQualifications.length,
      };
    } catch (error) {
      logger.error('Fallback search also failed', {
        searchQuery: request.searchQuery,
        error: error instanceof Error ? error.message : String(error)
      });

      return {
        success: false,
        qualifications: [],
        totalCount: 0,
      };
    }
  }

  /**
   * ローカル資格検索（暫定実装）
   */
  private async getLocalQualifications(searchQuery: string): Promise<BlueLampQualification[]> {
    // 暫定的なモックデータ（実際のDB検索に置き換える）
    const mockQualifications: BlueLampQualification[] = [
      {
        id: 'local-001',
        name: '基本情報技術者',
        category: 'IT',
        issuer: 'IPA',
        validityPeriod: {
          years: 0,
          description: '無期限'
        },
        description: 'ITエンジニアの登竜門的資格'
      },
      {
        id: 'local-002',
        name: '応用情報技術者',
        category: 'IT',
        issuer: 'IPA',
        validityPeriod: {
          years: 0,
          description: '無期限'
        },
        description: 'ITエンジニアの中級資格'
      }
    ];

    // 簡易的な文字列マッチング
    const filtered = mockQualifications.filter(qual =>
      qual.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      qual.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      qual.issuer.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return filtered;
  }

  /**
   * レスポンスの正規化
   */
  private normalizeResponse(rawData: any): BlueLampSearchResponse {
    try {
      // 外部APIのレスポンス形式を統一形式に変換
      if (rawData.success && Array.isArray(rawData.qualifications)) {
        return {
          success: true,
          qualifications: rawData.qualifications.map((item: any) => this.normalizeQualification(item)),
          totalCount: rawData.totalCount || rawData.qualifications.length,
        };
      }

      return {
        success: false,
        qualifications: [],
        totalCount: 0,
      };
    } catch (error) {
      logger.error('Response normalization failed', {
        error: error instanceof Error ? error.message : String(error)
      });

      return {
        success: false,
        qualifications: [],
        totalCount: 0,
      };
    }
  }

  /**
   * 単一の資格データを正規化
   */
  private normalizeQualification(item: any): BlueLampQualification {
    return {
      id: item.id || item.qualification_id || `bl-${Date.now()}-${Math.random()}`,
      name: item.name || item.qualification_name || '',
      category: item.category || item.type || 'その他',
      issuer: item.issuer || item.issuingOrganization || item.issuing_organization || '',
      validityPeriod: (item.validityPeriod || item.validity_period) ? {
        years: Number(item.validityPeriod?.years || item.validity_period?.years || 0),
        description: String(item.validityPeriod?.description || item.validity_period?.description || '')
      } : { years: 0, description: '' },
      description: item.description || '',
    };
  }

  /**
   * キャッシュから結果を取得
   */
  private getCachedResult(searchQuery: string): BlueLampSearchResponse | null {
    const normalizedQuery = searchQuery.toLowerCase().trim();
    const cached = this.cache.get(normalizedQuery);

    if (cached && (Date.now() - cached.timestamp) < this.cacheExpiryMs) {
      return cached.data;
    }

    if (cached) {
      // 期限切れのキャッシュを削除
      this.cache.delete(normalizedQuery);
    }

    return null;
  }

  /**
   * 結果をキャッシュに保存
   */
  private setCachedResult(searchQuery: string, result: BlueLampSearchResponse): void {
    const normalizedQuery = searchQuery.toLowerCase().trim();
    this.cache.set(normalizedQuery, {
      data: result,
      timestamp: Date.now(),
    });

    // キャッシュサイズ制限（最新1000件まで保持）
    if (this.cache.size > 1000) {
      const oldestKey = this.cache.keys().next().value as string;
      this.cache.delete(oldestKey);
    }
  }

  /**
   * 指定ミリ秒待機
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * キャッシュクリア（管理用メソッド）
   */
  clearCache(): void {
    this.cache.clear();
    logger.info('BlueLamp cache cleared');
  }

  /**
   * キャッシュ統計情報取得（管理用メソッド）
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

export const blueLampService = new BlueLampService();