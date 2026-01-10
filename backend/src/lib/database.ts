import { PrismaClient } from '@prisma/client';
import logger from './logger';

// Prismaクライアントのシングルトンインスタンス
class DatabaseConnection {
  private static instance: PrismaClient | null = null;

  static async getInstance(): Promise<PrismaClient> {
    if (!DatabaseConnection.instance) {
      logger.info('データベース接続を初期化中...');

      DatabaseConnection.instance = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      });

      try {
        // 接続テスト
        await DatabaseConnection.instance.$connect();
        logger.info('データベース接続成功');
      } catch (error) {
        logger.error('データベース接続失敗', {
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    }

    return DatabaseConnection.instance;
  }

  static async disconnect(): Promise<void> {
    if (DatabaseConnection.instance) {
      await DatabaseConnection.instance.$disconnect();
      DatabaseConnection.instance = null;
      logger.info('データベース接続を切断しました');
    }
  }
}

// シングルトンインスタンス用のPromise
let prismaInstance: Promise<PrismaClient> | null = null;

export function getPrismaInstance(): Promise<PrismaClient> {
  if (!prismaInstance) {
    prismaInstance = DatabaseConnection.getInstance();
  }
  return prismaInstance;
}

// 名前付きエクスポートでも利用可能にする
export const database = {
  prisma: null as PrismaClient | null,
  async initialize(): Promise<PrismaClient> {
    if (!this.prisma) {
      this.prisma = await DatabaseConnection.getInstance();
    }
    return this.prisma;
  }
};

export default DatabaseConnection;