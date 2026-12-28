import type { SupabaseClient } from '@supabase/supabase-js'

import { TREE_COOKIE, validTreeId } from '@/utils/tree/constants'

/** Tables whose rows belong to exactly one family tree. */
export const TREE_SCOPED_TABLES = new Set([
  'persons',
  'relationships',
  'custom_events',
  'gallery_items',
  'gallery_item_persons'
])

/** The active tree id from the browser cookie, or null before login/upgrade. */
export function readClientTreeId(): string | null {
  if (typeof document === 'undefined') return null
  const match = new RegExp(`(?:^|; )${TREE_COOKIE}=([^;]*)`).exec(
    document.cookie
  )
  return validTreeId(match ? decodeURIComponent(match[1]) : null)
}

type Row = Record<string, unknown>

function withTreeId<T>(values: T, treeId: string | null): T {
  if (!treeId) return values
  const add = (row: unknown): unknown => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return row
    const record = row as Row
    return record.tree_id ? record : { ...record, tree_id: treeId }
  }
  return (Array.isArray(values) ? values.map(add) : add(values)) as T
}

/**
 * Wraps a Supabase client so every query on a tree-scoped table is limited
 * to the active tree, and inserts/upserts get its `tree_id`. When no active
 * tree is known yet (before the database upgrade or before a tree cookie is
 * set) the client behaves as before: row-level security still limits rows to
 * the trees the user belongs to.
 *
 * Filtering is added when `.select()`/`.update()`/`.delete()` starts a query;
 * the returned builder is the real one, so further chaining and types are
 * unchanged.
 */
export function scopeSupabaseClient<T extends SupabaseClient>(
  client: T,
  getTreeId: () => string | null
): T {
  const originalFrom = client.from.bind(client)

  const from = (table: string) => {
    const builder = originalFrom(table as never)
    if (!TREE_SCOPED_TABLES.has(table)) return builder

    return new Proxy(builder as object, {
      get(target, prop) {
        const value = Reflect.get(target, prop, target)
        if (typeof value !== 'function') return value
        if (prop === 'select') {
          return (...args: unknown[]) => {
            const result = (value as (...a: unknown[]) => unknown).apply(
              target,
              args
            ) as {
              eq: (column: string, val: string) => unknown
            }
            const treeId = getTreeId()
            return treeId ? result.eq('tree_id', treeId) : result
          }
        }
        if (prop === 'insert' || prop === 'upsert') {
          return (values: unknown, ...rest: unknown[]) => {
            const result = value as (...a: unknown[]) => unknown
            return result.call(target, withTreeId(values, getTreeId()), ...rest)
          }
        }
        if (prop === 'update') {
          return (values: unknown, ...rest: unknown[]) => {
            const result = (value as (...a: unknown[]) => unknown).call(
              target,
              values,
              ...rest
            ) as { eq: (column: string, val: string) => unknown }
            const treeId = getTreeId()
            return treeId ? result.eq('tree_id', treeId) : result
          }
        }
        if (prop === 'delete') {
          return (...args: unknown[]) => {
            const result = (value as (...a: unknown[]) => unknown).apply(
              target,
              args
            ) as { eq: (column: string, val: string) => unknown }
            const treeId = getTreeId()
            return treeId ? result.eq('tree_id', treeId) : result
          }
        }
        return (value as (...a: unknown[]) => unknown).bind(target)
      }
    }) as typeof builder
  }

  return new Proxy(client, {
    get(target, prop) {
      if (prop === 'from') return from
      const value = Reflect.get(target, prop, target)
      return typeof value === 'function' ? value.bind(target) : value
    }
  }) as T
}
