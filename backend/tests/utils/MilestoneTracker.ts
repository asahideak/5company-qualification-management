import logger from '../../src/lib/logger';

/**
 * マイルストーントラッカー - @テスト品質検証（@9）が活用する処理時間計測ユーティリティ
 * Winston Loggerを使用し、開発時のみ詳細出力、本番では最小限のログ出力
 */
export class MilestoneTracker {
  private milestones: Record<string, number> = {};
  private startTime: number = Date.now();
  private currentTestName: string;
  private measurementStartTime?: number;

  constructor(testName: string) {
    this.currentTestName = testName;
    logger.info('MilestoneTracker initialized', { testName });
  }

  // 測定開始
  startMeasurement(): void {
    this.measurementStartTime = Date.now();
    logger.debug('測定開始', { testName: this.currentTestName });
  }

  // 測定終了
  endMeasurement(): void {
    if (this.measurementStartTime) {
      const duration = Date.now() - this.measurementStartTime;
      logger.debug('測定終了', {
        testName: this.currentTestName,
        duration: `${duration}ms`
      });
    }
  }

  // マイルストーン記録（テスト中で使用されるメソッド名）
  recordMilestone(name: string): void {
    this.mark(name);
  }

  // 全結果の取得
  getAllResults(): any {
    return {
      testName: this.currentTestName,
      milestones: this.milestones,
      totalTime: this.getElapsed(),
      summary: this.generateSummary()
    };
  }

  private generateSummary(): Array<{ from: string; to: string; duration: number }> {
    const entries = Object.entries(this.milestones).sort((a, b) => a[1] - b[1]);
    const steps: Array<{ from: string; to: string; duration: number }> = [];

    for (let i = 1; i < entries.length; i++) {
      const prev = entries[i-1];
      const curr = entries[i];

      if (prev && curr) {
        const diff = (curr[1] - prev[1]) / 1000;
        steps.push({
          from: prev[0],
          to: curr[0],
          duration: parseFloat(diff.toFixed(2))
        });
      }
    }

    return steps;
  }

  // 操作の設定
  setOperation(op: string): void {
    logger.debug('テスト操作開始', {
      operation: op,
      elapsed: this.getElapsed()
    });
  }

  // マイルストーンの記録
  mark(name: string): void {
    this.milestones[name] = Date.now();
    logger.debug('マイルストーン到達', {
      milestone: name,
      elapsed: this.getElapsed()
    });
  }

  // 結果表示（@9のデバッグで重要）
  summary(): void {
    const entries = Object.entries(this.milestones).sort((a, b) => a[1] - b[1]);
    const steps: Array<{ from: string; to: string; duration: number }> = [];

    for (let i = 1; i < entries.length; i++) {
      const prev = entries[i-1];
      const curr = entries[i];

      if (prev && curr) {
        const diff = (curr[1] - prev[1]) / 1000;
        steps.push({
          from: prev[0],
          to: curr[0],
          duration: parseFloat(diff.toFixed(2))
        });
      }
    }

    logger.info('処理時間分析完了', {
      totalTime: this.getElapsed(),
      steps,
      totalSteps: entries.length
    });
  }

  // 経過時間の取得
  private getElapsed(): string {
    return `${((Date.now() - this.startTime) / 1000).toFixed(2)}秒`;
  }

  // 結果ログ出力（テスト名付き）
  logResults(testName: string): void {
    const entries = Object.entries(this.milestones).sort((a, b) => a[1] - b[1]);
    const steps: Array<{ from: string; to: string; duration: number }> = [];

    for (let i = 1; i < entries.length; i++) {
      const prev = entries[i-1];
      const curr = entries[i];

      if (prev && curr) {
        const diff = (curr[1] - prev[1]) / 1000;
        steps.push({
          from: prev[0],
          to: curr[0],
          duration: parseFloat(diff.toFixed(2))
        });
      }
    }

    logger.info(`${testName} - 処理時間分析`, {
      testName,
      totalTime: this.getElapsed(),
      steps,
      totalSteps: entries.length
    });
  }
}