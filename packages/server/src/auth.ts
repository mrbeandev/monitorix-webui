import type { MiddlewareHandler } from 'hono';

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    let dummy = 0;
    for (let i = 0; i < b.length; i++) dummy |= b.charCodeAt(i);
    return false;
  }
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function basicAuth(credentials: string | null, realm = 'Monitorix Web UI'): MiddlewareHandler {
  if (!credentials) return async (_c, next) => next();
  const expected = `Basic ${Buffer.from(credentials, 'utf8').toString('base64')}`;

  return async (c, next) => {
    const got = c.req.header('Authorization') ?? '';
    if (!timingSafeEqual(got, expected)) {
      c.header('WWW-Authenticate', `Basic realm="${realm}"`);
      return c.text('Authentication required', 401);
    }
    await next();
  };
}
