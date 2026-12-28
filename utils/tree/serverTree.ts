import { cookies } from 'next/headers'
import { cache } from 'react'

import type { AccessibleTree, TreeRole } from '@/types'
import {
  getIsAdmin,
  getProfile,
  getSupabase,
  getUser
} from '@/utils/supabase/queries'
import { TREE_COOKIE, validTreeId } from '@/utils/tree/constants'

// Trees the signed-in user can open, with the role they hold in each. A
// global admin gets every tree as admin. Returns [] before the multi-tree
// upgrade (missing tables), which callers treat as the old single-tree mode.
export const getAccessibleTrees = cache(async (): Promise<AccessibleTree[]> => {
  const [user, supabase] = await Promise.all([getUser(), getSupabase()])
  if (!user) return []

  const [treesRes, membersRes, isAdmin] = await Promise.all([
    supabase
      .from('trees')
      .select('id, name, description, created_at')
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('tree_members')
      .select('tree_id, role')
      .eq('user_id', user.id),
    getIsAdmin()
  ])

  if (treesRes.error || membersRes.error) return []

  const roleByTree = new Map<string, TreeRole>()
  for (const row of membersRes.data ?? []) {
    roleByTree.set(row.tree_id as string, row.role as TreeRole)
  }

  return (treesRes.data ?? [])
    .map((tree) => {
      const role: TreeRole | null = isAdmin
        ? 'admin'
        : (roleByTree.get(tree.id as string) ?? null)
      return role
        ? {
            id: tree.id as string,
            name: tree.name as string,
            description: (tree.description as string | null) ?? null,
            role
          }
        : null
    })
    .filter((tree): tree is AccessibleTree => tree !== null)
})

export interface ActiveTreeState {
  trees: AccessibleTree[]
  tree: AccessibleTree | null
  activeTreeId: string | null
  role: TreeRole | null
  isTreeAdmin: boolean
  canEdit: boolean
  /** True when the database has not been upgraded to multi-tree yet. */
  isLegacy: boolean
}

export async function getActiveTree(): Promise<ActiveTreeState> {
  const [trees, cookieStore, profile] = await Promise.all([
    getAccessibleTrees(),
    cookies(),
    getProfile()
  ])

  if (trees.length === 0) {
    const isActive = profile?.is_active === true
    const canEdit =
      isActive && (profile?.role === 'admin' || profile?.role === 'editor')
    return {
      trees: [],
      tree: null,
      activeTreeId: null,
      role: canEdit ? 'editor' : null,
      isTreeAdmin: isActive && profile?.role === 'admin',
      canEdit,
      isLegacy: true
    }
  }

  const cookieId = validTreeId(cookieStore.get(TREE_COOKIE)?.value)
  const tree = trees.find((item) => item.id === cookieId) ?? trees[0]
  const role = tree.role

  return {
    trees,
    tree,
    activeTreeId: tree.id,
    role,
    isTreeAdmin: role === 'admin',
    canEdit: role === 'admin' || role === 'editor',
    isLegacy: false
  }
}
