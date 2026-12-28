import { createHash } from 'node:crypto'

import { describe, expect, it } from 'bun:test'

import {
  generateShareToken,
  hashShareToken,
  isValidShareToken
} from '@/utils/share'

describe('share tokens', () => {
  it('hashes tokens as lowercase sha256 hex', () => {
    const token = 'abcDEF0123456789_-abcDEF01'
    const expected = createHash('sha256').update(token).digest('hex')
    expect(hashShareToken(token)).toBe(expected)
    expect(hashShareToken(token)).toMatch(/^[0-9a-f]{64}$/)
  })

  it('generates readable random tokens whose hash matches', () => {
    const a = generateShareToken()
    const b = generateShareToken()
    expect(a.token).not.toBe(b.token)
    expect(isValidShareToken(a.token)).toBe(true)
    expect(a.tokenHash).toBe(hashShareToken(a.token))
    expect(a.tokenHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('accepts URL-safe tokens of length 24 to 64 only', () => {
    expect(isValidShareToken('a'.repeat(24))).toBe(true)
    expect(isValidShareToken('a'.repeat(64))).toBe(true)
    expect(isValidShareToken('a'.repeat(23))).toBe(false)
    expect(isValidShareToken('a'.repeat(65))).toBe(false)
    expect(isValidShareToken('has space in the token value')).toBe(false)
    expect(isValidShareToken('abc/def+ghi=abc/def+ghi=abc')).toBe(false)
    expect(isValidShareToken('')).toBe(false)
  })
})
