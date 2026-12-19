import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  APPLICANT_COOKIE_NAME,
  HR_COOKIE_NAME,
  normalizePortal,
  getCookieName,
  signSession,
  verifySession,
  getSessionCookieOptions,
  getSession,
} from '@/lib/auth/session';
import { __setMockHeaders, __setMockCookies, __resetMocks } from 'next/headers';

describe('Authentication & Dual-Portal Session Module', () => {
  afterEach(() => {
    __resetMocks();
  });

  it('hashes passwords securely and verifies matching vs non-matching passwords', async () => {
    const hash1 = await hashPassword('Applicant123!');
    const hash2 = await hashPassword('Applicant123!');
    assert.notEqual(hash1, 'Applicant123!');
    assert.notEqual(hash1, hash2); // unique salts
    assert.equal(await verifyPassword('Applicant123!', hash1), true);
    assert.equal(await verifyPassword('WrongPass!', hash1), false);
    assert.equal(await verifyPassword('', hash1), false);
    await assert.rejects(() => hashPassword(''), /Password is required/);
  });

  it('signs and verifies HS256 JWT tokens and rejects tampered tokens', async () => {
    const token = await signSession({ sub: 'u_1', email: 'test@example.com', role: 'applicant' }, '1h');
    const payload = await verifySession(token);
    assert.equal(payload.sub, 'u_1');
    assert.equal(payload.email, 'test@example.com');
    assert.equal(payload.role, 'applicant');

    const tampered = `${token.slice(0, -4)}XXXX`;
    assert.equal(await verifySession(tampered), null);
    assert.equal(await verifySession(''), null);
  });

  it('maps portal names to independent cookies and derives secure cookie flags properly', () => {
    assert.equal(normalizePortal('applicant'), 'applicant');
    assert.equal(normalizePortal('hr'), 'hr');
    assert.equal(normalizePortal('admin'), 'hr');
    assert.equal(getCookieName('applicant'), APPLICANT_COOKIE_NAME);
    assert.equal(getCookieName('hr'), HR_COOKIE_NAME);

    const prevEnv = process.env.NODE_ENV;
    const prevUrl = process.env.APP_URL;
    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_URL = 'https://cvscreen-ai.vercel.app';
      assert.equal(getSessionCookieOptions('hr').secure, true);
      assert.equal(getSessionCookieOptions('hr').name, HR_COOKIE_NAME);

      process.env.APP_URL = 'http://localhost:3000';
      assert.equal(getSessionCookieOptions('applicant').secure, false);
      assert.equal(getSessionCookieOptions('applicant').name, APPLICANT_COOKIE_NAME);

      // Request protocol overrides APP_URL so local http://localhost works even if APP_URL is https://
      const localReq = { url: 'http://localhost:3000/api/auth/signup', headers: new Headers() };
      process.env.APP_URL = 'https://cvscreen-ai.vercel.app';
      assert.equal(getSessionCookieOptions('applicant', localReq).secure, false);

      const vercelHttpsReq = {
        url: 'http://cvscreen-ai.vercel.app/api/auth/signup',
        headers: new Headers({ 'x-forwarded-proto': 'https' }),
      };
      assert.equal(getSessionCookieOptions('applicant', vercelHttpsReq).secure, true);
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.APP_URL = prevUrl;
    }
  });

  it('keeps HR and Applicant sessions strictly isolated when both cookies coexist', async () => {
    const hrToken = await signSession({ sub: 'u_hr', email: 'hr@cvscreen.ai', role: 'hr' });
    const appToken = await signSession({ sub: 'u_app', email: 'applicant@demo.com', role: 'applicant' });

    __setMockCookies({
      [HR_COOKIE_NAME]: hrToken,
      [APPLICANT_COOKIE_NAME]: appToken,
    });

    // HR portal route header resolves HR session
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    const hrSession = await getSession();
    assert.equal(hrSession?.sub, 'u_hr');
    assert.equal(hrSession?.role, 'hr');

    // Applicant portal route header resolves Applicant session
    __setMockHeaders({ 'x-cvscreen-portal': 'applicant' });
    const appSession = await getSession();
    assert.equal(appSession?.sub, 'u_app');
    assert.equal(appSession?.role, 'applicant');

    // Cross-role cookie injection is rejected
    __setMockCookies({ [HR_COOKIE_NAME]: appToken });
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    assert.equal(await getSession('hr'), null);
  });
});
