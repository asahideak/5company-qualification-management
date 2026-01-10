import jwt from 'jsonwebtoken';
import { JWTPayload, RefreshTokenPayload } from '../types';
import logger from './logger';

const JWT_SECRET = process.env.JWT_SECRET_KEY;
const REFRESH_SECRET = process.env.SESSION_SECRET;

if (!JWT_SECRET || !REFRESH_SECRET) {
  throw new Error('JWT_SECRET_KEY and SESSION_SECRET must be defined in environment variables');
}

// TypeScript向けに型アサーション
const JWT_SECRET_SAFE: string = JWT_SECRET;
const REFRESH_SECRET_SAFE: string = REFRESH_SECRET;

// JWTトークン設定
const JWT_EXPIRES_IN = '15m'; // アクセストークン：15分
const REFRESH_EXPIRES_IN = '7d'; // リフレッシュトークン：7日

export class JWTService {
  /**
   * アクセストークンを生成する
   */
  static generateAccessToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    try {
      const tokenPayload = {
        ...payload,
        jti: Math.random().toString(36).substring(2) + Date.now().toString(36), // JWT ID for uniqueness
      };

      const token = jwt.sign(tokenPayload, JWT_SECRET_SAFE, {
        expiresIn: JWT_EXPIRES_IN,
        issuer: 'qualification-mgmt-backend',
        audience: 'qualification-mgmt-frontend',
      });

      logger.debug('アクセストークン生成完了', {
        employee_id: payload.employee_id,
        is_admin: payload.is_admin,
      });

      return token;
    } catch (error) {
      logger.error('アクセストークン生成エラー', {
        error: error instanceof Error ? error.message : String(error),
        employee_id: payload.employee_id,
      });
      throw new Error('Failed to generate access token');
    }
  }

  /**
   * リフレッシュトークンを生成する
   */
  static generateRefreshToken(payload: Omit<RefreshTokenPayload, 'iat' | 'exp'>): string {
    try {
      const tokenPayload = {
        ...payload,
        jti: Math.random().toString(36).substring(2) + Date.now().toString(36), // JWT ID for uniqueness
      };

      const token = jwt.sign(tokenPayload, REFRESH_SECRET_SAFE, {
        expiresIn: REFRESH_EXPIRES_IN,
        issuer: 'qualification-mgmt-backend',
        audience: 'qualification-mgmt-frontend',
      });

      logger.debug('リフレッシュトークン生成完了', {
        employee_id: payload.employee_id,
        tokenVersion: payload.tokenVersion,
      });

      return token;
    } catch (error) {
      logger.error('リフレッシュトークン生成エラー', {
        error: error instanceof Error ? error.message : String(error),
        employee_id: payload.employee_id,
      });
      throw new Error('Failed to generate refresh token');
    }
  }

  /**
   * アクセストークンを検証する
   */
  static verifyAccessToken(token: string): JWTPayload {
    try {
      const decoded = jwt.verify(token, JWT_SECRET_SAFE, {
        issuer: 'qualification-mgmt-backend',
        audience: 'qualification-mgmt-frontend',
      }) as JWTPayload;

      logger.debug('アクセストークン検証成功', {
        employee_id: decoded.employee_id,
        exp: new Date(decoded.exp * 1000).toISOString(),
      });

      return decoded;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        logger.warn('アクセストークン検証失敗', {
          error: error.message,
          token: token.substring(0, 20) + '...',
        });
        throw new Error('Invalid access token');
      } else if (error instanceof jwt.TokenExpiredError) {
        logger.warn('アクセストークン期限切れ', {
          expiredAt: error.expiredAt?.toISOString(),
        });
        throw new Error('Access token expired');
      } else {
        logger.error('アクセストークン検証エラー', {
          error: error instanceof Error ? error.message : String(error),
        });
        throw new Error('Token verification failed');
      }
    }
  }

  /**
   * リフレッシュトークンを検証する
   */
  static verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const decoded = jwt.verify(token, REFRESH_SECRET_SAFE, {
        issuer: 'qualification-mgmt-backend',
        audience: 'qualification-mgmt-frontend',
      }) as RefreshTokenPayload;

      logger.debug('リフレッシュトークン検証成功', {
        employee_id: decoded.employee_id,
        tokenVersion: decoded.tokenVersion,
        exp: new Date(decoded.exp * 1000).toISOString(),
      });

      return decoded;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        logger.warn('リフレッシュトークン検証失敗', {
          error: error.message,
          token: token.substring(0, 20) + '...',
        });
        throw new Error('Invalid refresh token');
      } else if (error instanceof jwt.TokenExpiredError) {
        logger.warn('リフレッシュトークン期限切れ', {
          expiredAt: error.expiredAt?.toISOString(),
        });
        throw new Error('Refresh token expired');
      } else {
        logger.error('リフレッシュトークン検証エラー', {
          error: error instanceof Error ? error.message : String(error),
        });
        throw new Error('Token verification failed');
      }
    }
  }

  /**
   * トークンから社員IDを抽出する（検証なし、デコードのみ）
   */
  static decodeToken(token: string): { employee_id?: string } | null {
    try {
      const decoded = jwt.decode(token) as any;
      return decoded && decoded.employee_id ? { employee_id: decoded.employee_id } : null;
    } catch {
      return null;
    }
  }
}