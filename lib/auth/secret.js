const PUBLIC_EXAMPLE_SECRET = 'cvscreen-super-secret-jwt-token-change-in-production-32chars';
const DEV_FALLBACK = 'dev-only-insecure-secret-do-not-use-in-production';

/** Returns the HMAC key for session tokens. Production refuses to run without a real secret. */
export function getJwtSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 32 || secret === PUBLIC_EXAMPLE_SECRET) {
      throw new Error('JWT_SECRET must be set to a unique random value of 32+ characters in production.');
    }
    return new TextEncoder().encode(secret);
  }
  return new TextEncoder().encode(secret || DEV_FALLBACK);
}
