import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../../../src/lib/firebase-admin.ts';
import {
  agriRepository,
  DEFAULT_DEMO_USER_UID,
  DEFAULT_DEMO_EMAIL,
} from '../repositories/agriRepository.ts';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name?: string;
  authProvider: 'firebase' | 'demo';
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

const TEST_HMAC_SECRET = 'agriverse-ci-firebase-test-verifier-secret-2026';

/**
 * Helper used ONLY in automated node:test suites (when NODE_ENV === 'test')
 * to mint deterministic signed test tokens representing Firebase ID token claims
 * (including expiration and signature verification).
 */
export function createSignedTestIdToken(claims: {
  uid: string;
  email: string;
  name?: string;
  exp?: number;
}): string {
  const payload = {
    uid: claims.uid,
    email: claims.email,
    name: claims.name,
    exp: claims.exp ?? Math.floor(Date.now() / 1000) + 3600,
    iss: 'https://securetoken.google.com/agriverse-test',
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', TEST_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `fbtest.${encodedPayload}.${signature}`;
}

function verifySignedTestIdToken(token: string): {
  uid: string;
  email: string;
  name?: string;
} {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'fbtest') {
    throw new Error('INVALID_TOKEN: Malformed token structure.');
  }
  const [, encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TEST_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (signature !== expectedSig) {
    throw new Error('INVALID_TOKEN: Token cryptographic signature verification failed.');
  }

  const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
    uid: string;
    email: string;
    name?: string;
    exp: number;
  };

  if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('TOKEN_EXPIRED: Firebase ID token has expired.');
  }
  if (!decoded.uid || !decoded.email) {
    throw new Error('INVALID_TOKEN: Missing uid or email claim.');
  }

  return {
    uid: decoded.uid,
    email: decoded.email,
    name: decoded.name,
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  // Support explicit isolated Demo Mode header for unauthenticated public demo sandbox
  const demoHeader = req.headers['x-agriverse-demo-mode'];
  if (!authHeader && demoHeader === 'true') {
    await agriRepository.ensureDemoSeedInCloudSql();
    req.authUser = {
      uid: DEFAULT_DEMO_USER_UID,
      email: DEFAULT_DEMO_EMAIL,
      authProvider: 'demo',
    };
    return next();
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Provide a valid Firebase Bearer ID token.',
      },
    });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Empty Bearer token.',
      },
    });
  }

  // Automated test environment token verifier (strictly disabled outside automated test runner)
  if (process.env.NODE_ENV === 'test' && token.startsWith('fbtest.')) {
    try {
      const verified = verifySignedTestIdToken(token);
      await agriRepository.ensureUserProfile(verified.uid, verified.email, verified.name);
      req.authUser = {
        uid: verified.uid,
        email: verified.email,
        name: verified.name,
        authProvider: 'firebase',
      };
      return next();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid or expired token';
      return res.status(401).json({
        success: false,
        error: {
          code: msg.startsWith('TOKEN_EXPIRED') ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
          message: msg,
        },
      });
    }
  }

  // Canonical Firebase Authentication ID Token Verification
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@agriverse.local`;
    await agriRepository.ensureUserProfile(decoded.uid, email, decoded.name);
    req.authUser = {
      uid: decoded.uid,
      email,
      name: decoded.name,
      authProvider: 'firebase',
    };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired Firebase authentication ID token.',
      },
    });
  }
}
