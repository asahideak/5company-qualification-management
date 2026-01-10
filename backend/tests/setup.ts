import 'dotenv/config';
import { execSync } from 'child_process';
import DatabaseConnection from '../src/lib/database';

// テスト前の初期化処理
beforeAll(async () => {
  console.log('🚀 統合テスト環境セットアップ開始...');

  try {
    // データベース接続テスト
    await DatabaseConnection.getInstance();
    console.log('✅ データベース接続確認完了');

    // Prismaマイグレーション実行（テスト環境）
    if (process.env.DATABASE_URL) {
      try {
        execSync('npx prisma db push --force-reset', {
          stdio: 'inherit',
          cwd: process.cwd(),
        });
        console.log('✅ Prismaデータベース初期化完了');
      } catch (error) {
        console.warn('⚠️ Prismaデータベース初期化をスキップ（マイグレーション未完了の可能性）');
        console.warn('DATABASE_URL が未設定の可能性があります:', process.env.DATABASE_URL?.substring(0, 50) + '...');
      }
    } else {
      console.warn('⚠️ DATABASE_URL が設定されていないため、データベース初期化をスキップします');
    }

    console.log('🎯 統合テスト環境セットアップ完了\n');
  } catch (error) {
    console.error('❌ 統合テスト環境セットアップ失敗:', error);
    throw error;
  }
}, 60000); // 60秒のタイムアウト

// テスト後のクリーンアップ処理
afterAll(async () => {
  try {
    await DatabaseConnection.disconnect();
    console.log('🧹 統合テスト環境クリーンアップ完了');
  } catch (error) {
    console.error('❌ クリーンアップエラー:', error);
  }
});