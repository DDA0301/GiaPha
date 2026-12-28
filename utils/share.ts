import { createHash, randomBytes } from 'node:crypto'

const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24,64}$/

export function hashShareToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateShareToken(): { token: string; tokenHash: string } {
  const token = randomBytes(24).toString('base64url')
  return { token, tokenHash: hashShareToken(token) }
}

export function isValidShareToken(token: string): boolean {
  return SHARE_TOKEN_PATTERN.test(token)
}
