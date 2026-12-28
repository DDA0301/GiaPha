import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'bun:test'

import {
  scopeSupabaseClient,
  TREE_SCOPED_TABLES
} from '@/utils/supabase/treeScope'

const TREE_ID = '11111111-1111-4111-8111-111111111111'

type FakeBuilder = {
  [op: string]: unknown
  then: (resolve: (value: unknown) => void) => void
}

function fakeClient() {
  const calls: Array<{ table: string; ops: Array<[string, ...unknown[]]> }> = []
  const makeBuilder = (table: string) => {
    const ops: Array<[string, ...unknown[]]> = []
    calls.push({ table, ops })
    const builder: Record<string, unknown> = {}
    for (const op of ['select', 'insert', 'upsert', 'update', 'delete', 'eq']) {
      builder[op] = (...args: unknown[]) => {
        ops.push([op, ...args])
        return builder
      }
    }
    builder.then = (resolve: (value: unknown) => void) =>
      resolve({ data: [], error: null })
    return builder as FakeBuilder
  }
  return {
    calls,
    client: { from: (table: string) => makeBuilder(table) }
  }
}

function scope(client: unknown, treeId: string | null) {
  return scopeSupabaseClient(
    client as SupabaseClient,
    () => treeId
  ) as unknown as {
    from: (table: string) => FakeBuilder & {
      select: (...args: unknown[]) => unknown
      insert: (...args: unknown[]) => unknown
      upsert: (...args: unknown[]) => unknown
      update: (...args: unknown[]) => unknown
      delete: (...args: unknown[]) => unknown
    }
  }
}

describe('scopeSupabaseClient', () => {
  it('scopes only tree-owned tables', () => {
    expect(TREE_SCOPED_TABLES.has('persons')).toBe(true)
    expect(TREE_SCOPED_TABLES.has('relationships')).toBe(true)
    expect(TREE_SCOPED_TABLES.has('trees')).toBe(false)
    expect(TREE_SCOPED_TABLES.has('tree_members')).toBe(false)
  })

  it('adds a tree_id filter to select, update and delete', () => {
    const { calls, client } = fakeClient()
    const scoped = scope(client, TREE_ID)

    scoped.from('persons').select('*')
    scoped.from('persons').update({ full_name: 'A' })
    scoped.from('persons').delete()
    expect(calls).toHaveLength(3)
    for (const call of calls) {
      expect(call.ops).toContainEqual(['eq', 'tree_id', TREE_ID])
    }
  })

  it('injects tree_id into insert and upsert rows without overwriting it', () => {
    const { calls, client } = fakeClient()
    const scoped = scope(client, TREE_ID)
    scoped.from('persons').insert({ full_name: 'A' })
    scoped
      .from('persons')
      .insert([{ full_name: 'B' }, { full_name: 'C', tree_id: 'other' }])
    scoped.from('persons').upsert({ id: 'x' })

    expect(calls[0].ops[0]).toEqual([
      'insert',
      { full_name: 'A', tree_id: TREE_ID }
    ])
    expect(calls[1].ops[0]).toEqual([
      'insert',
      [
        { full_name: 'B', tree_id: TREE_ID },
        { full_name: 'C', tree_id: 'other' }
      ]
    ])
    expect(calls[2].ops[0]).toEqual(['upsert', { id: 'x', tree_id: TREE_ID }])
  })

  it('leaves non-scoped tables untouched', () => {
    const { calls, client } = fakeClient()
    const scoped = scope(client, TREE_ID)
    scoped.from('trees').select('*')
    expect(calls[0].ops).toEqual([['select', '*']])
  })

  it('passes through when no tree is active yet', () => {
    const { calls, client } = fakeClient()
    const scoped = scope(client, null)
    scoped.from('persons').insert({ full_name: 'A' })
    expect(calls[0].ops).toEqual([['insert', { full_name: 'A' }]])
  })
})
