type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogMessage {
  level: LogLevel;
  message: string;
  data?: unknown;
  timestamp: string;
}

class Logger {
  private isDevelopment = import.meta.env.MODE === 'development';
  private isE2EMode = import.meta.env.VITE_E2E_MODE === 'true';

  private formatMessage(level: LogLevel, message: string, data?: unknown): LogMessage {
    return {
      level,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  private shouldLog(level: LogLevel): boolean {
    if (this.isE2EMode) return false;
    if (this.isDevelopment) return true;
    return level === 'warn' || level === 'error';
  }

  debug(message: string, data?: unknown): void {
    if (this.shouldLog('debug')) {
      const logMessage = this.formatMessage('debug', message, data);
      console.log(`[${logMessage.timestamp}] DEBUG: ${message}`, data || '');
    }
  }

  info(message: string, data?: unknown): void {
    if (this.shouldLog('info')) {
      const logMessage = this.formatMessage('info', message, data);
      console.log(`[${logMessage.timestamp}] INFO: ${message}`, data || '');
    }
  }

  warn(message: string, data?: unknown): void {
    if (this.shouldLog('warn')) {
      const logMessage = this.formatMessage('warn', message, data);
      console.warn(`[${logMessage.timestamp}] WARN: ${message}`, data || '');
    }
  }

  error(message: string, error?: unknown): void {
    if (this.shouldLog('error')) {
      const logMessage = this.formatMessage('error', message, error);
      console.error(`[${logMessage.timestamp}] ERROR: ${message}`, error || '');
    }
  }
}

export const logger = new Logger();