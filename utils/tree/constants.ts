import { isUuid } from '@/utils/uuid'

export const TREE_COOKIE = 'tree_id'
export const TREE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function validTreeId(value: string | null | undefined): string | null {
  return value && isUuid(value) ? value : null
}
