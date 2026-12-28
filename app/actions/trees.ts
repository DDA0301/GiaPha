'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

import { getServerTranslations } from '@/lib/i18n/server'
import type { TreeRole } from '@/types'
import { isMissingDatabaseFunction } from '@/utils/supabase/missingFunction'
import { getIsAdmin, getSupabase, getUser } from '@/utils/supabase/queries'
import { TREE_COOKIE, TREE_COOKIE_MAX_AGE } from '@/utils/tree/constants'
import { getAccessibleTrees } from '@/utils/tree/serverTree'
import { isUuid } from '@/utils/uuid'

export interface TreeActionResult {
  success?: boolean
  error?: string
  treeId?: string
}

type Translate = Awaited<ReturnType<typeof getServerTranslations>>['t']

const MAX_TREE_NAME = 120

async function setTreeCookie(treeId: string) {
  const store = await cookies()
  store.set(TREE_COOKIE, treeId, {
    path: '/',
    maxAge: TREE_COOKIE_MAX_AGE,
    sameSite: 'lax'
  })
}

function revalidateTrees() {
  revalidatePath('/dashboard', 'layout')
}

async function requireTreeAdmin(
  t: Translate,
  treeId: string
): Promise<{ error?: string }> {
  if (!isUuid(treeId)) return { error: t('treeAccessDenied') }
  const [trees, isAdmin] = await Promise.all([
    getAccessibleTrees(),
    getIsAdmin()
  ])
  if (isAdmin) return {}
  const tree = trees.find((item) => item.id === treeId)
  if (!tree || tree.role !== 'admin') return { error: t('treeAccessDenied') }
  return {}
}

async function countTreeAdmins(treeId: string): Promise<number> {
  const supabase = await getSupabase()
  const { data } = await supabase
    .from('tree_members')
    .select('user_id')
    .eq('tree_id', treeId)
    .eq('role', 'admin')
  return data?.length ?? 0
}

export async function switchTreeAction(
  treeId: string
): Promise<TreeActionResult> {
  const { t } = await getServerTranslations()
  if (!isUuid(treeId)) return { error: t('treeNotAvailable') }

  const trees = await getAccessibleTrees()
  if (!trees.some((tree) => tree.id === treeId)) {
    return { error: t('treeNotAvailable') }
  }

  await setTreeCookie(treeId)
  revalidateTrees()
  return { success: true, treeId }
}

export async function createTreeAction(
  name: string,
  description?: string
): Promise<TreeActionResult> {
  const [{ t }, isAdmin, user] = await Promise.all([
    getServerTranslations(),
    getIsAdmin(),
    getUser()
  ])
  if (!isAdmin || !user) return { error: t('treeAccessDenied') }

  const trimmedName = name.trim()
  if (!trimmedName || trimmedName.length > MAX_TREE_NAME) {
    return { error: t('treeNameInvalid') }
  }

  const supabase = await getSupabase()
  const { data: tree, error } = await supabase
    .from('trees')
    .insert({
      name: trimmedName,
      description: description?.trim() || null,
      created_by: user.id
    })
    .select('id')
    .single()

  if (error || !tree) {
    console.error('Failed to create tree:', error)
    return { error: t('treeCreateError') }
  }

  const treeId = tree.id as string
  const { error: memberError } = await supabase.from('tree_members').insert({
    tree_id: treeId,
    user_id: user.id,
    role: 'admin'
  })
  if (memberError) {
    console.error('Failed to add creator to new tree:', memberError)
  }

  await setTreeCookie(treeId)
  revalidateTrees()
  return { success: true, treeId }
}

export async function renameTreeAction(
  treeId: string,
  name: string
): Promise<TreeActionResult> {
  const { t } = await getServerTranslations()
  const access = await requireTreeAdmin(t, treeId)
  if (access.error) return { error: access.error }

  const trimmedName = name.trim()
  if (!trimmedName || trimmedName.length > MAX_TREE_NAME) {
    return { error: t('treeNameInvalid') }
  }

  const supabase = await getSupabase()
  const { error } = await supabase
    .from('trees')
    .update({ name: trimmedName, updated_at: new Date().toISOString() })
    .eq('id', treeId)

  if (error) {
    console.error('Failed to rename tree:', error)
    return { error: t('treeUpdateError') }
  }

  revalidateTrees()
  return { success: true }
}

export async function deleteTreeAction(
  treeId: string
): Promise<TreeActionResult> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('treeAccessDenied') }
  if (!isUuid(treeId)) return { error: t('treeAccessDenied') }

  const trees = await getAccessibleTrees()
  if (trees.length <= 1) return { error: t('treeLastDeleteBlocked') }

  const supabase = await getSupabase()
  const { error } = await supabase.from('trees').delete().eq('id', treeId)
  if (error) {
    console.error('Failed to delete tree:', error)
    return { error: t('treeDeleteError') }
  }

  const cookieStore = await cookies()
  if (cookieStore.get(TREE_COOKIE)?.value === treeId) {
    const remaining = trees.find((tree) => tree.id !== treeId)
    if (remaining) await setTreeCookie(remaining.id)
  }

  revalidateTrees()
  return { success: true }
}

export async function addTreeMemberAction(
  treeId: string,
  userId: string,
  role: TreeRole
): Promise<TreeActionResult> {
  const { t } = await getServerTranslations()
  const access = await requireTreeAdmin(t, treeId)
  if (access.error) return { error: access.error }
  if (role !== 'admin' && role !== 'editor' && role !== 'member') {
    return { error: t('treeMemberInvalidRole') }
  }
  if (!isUuid(userId)) return { error: t('treeMemberNotFound') }

  const supabase = await getSupabase()
  const { error } = await supabase.rpc('add_tree_member_by_user_id', {
    p_tree_id: treeId,
    p_user_id: userId,
    p_role: role
  })

  if (error) {
    if (isMissingDatabaseFunction(error)) {
      return { error: t('treeMemberUpgradeRequired') }
    }
    if (error.message.includes('user_not_approved')) {
      return { error: t('treeMemberNotApproved') }
    }
    if (error.message.includes('user_not_found') || error.code === 'P0002') {
      return { error: t('treeMemberNotFound') }
    }
    if (error.message.includes('invalid_role')) {
      return { error: t('treeMemberInvalidRole') }
    }
    if (error.message.includes('last_admin')) {
      return { error: t('treeLastAdminBlocked') }
    }
    console.error('Failed to add tree member:', error)
    return { error: t('treeMemberAddError') }
  }

  revalidatePath('/dashboard/trees')
  return { success: true }
}

export async function updateTreeMemberRoleAction(
  treeId: string,
  userId: string,
  role: TreeRole
): Promise<TreeActionResult> {
  const { t } = await getServerTranslations()
  const access = await requireTreeAdmin(t, treeId)
  if (access.error) return { error: access.error }
  if (role !== 'admin' && role !== 'editor' && role !== 'member') {
    return { error: t('treeMemberInvalidRole') }
  }
  if (!isUuid(treeId) || !isUuid(userId)) {
    return { error: t('treeMemberUpdateError') }
  }

  const supabase = await getSupabase()
  const { data: current } = await supabase
    .from('tree_members')
    .select('role')
    .eq('tree_id', treeId)
    .eq('user_id', userId)
    .maybeSingle()

  if (current?.role === 'admin' && role !== 'admin') {
    if ((await countTreeAdmins(treeId)) <= 1) {
      return { error: t('treeLastAdminBlocked') }
    }
  }

  const { error } = await supabase
    .from('tree_members')
    .update({ role })
    .eq('tree_id', treeId)
    .eq('user_id', userId)

  if (error) {
    console.error('Failed to update tree member role:', error)
    return { error: t('treeMemberUpdateError') }
  }

  revalidatePath('/dashboard/trees')
  revalidateTrees()
  return { success: true }
}

export async function removeTreeMemberAction(
  treeId: string,
  userId: string
): Promise<TreeActionResult> {
  const { t } = await getServerTranslations()
  const access = await requireTreeAdmin(t, treeId)
  if (access.error) return { error: access.error }
  if (!isUuid(treeId) || !isUuid(userId)) {
    return { error: t('treeMemberRemoveError') }
  }

  const supabase = await getSupabase()
  const { data: current } = await supabase
    .from('tree_members')
    .select('role')
    .eq('tree_id', treeId)
    .eq('user_id', userId)
    .maybeSingle()

  if (current?.role === 'admin' && (await countTreeAdmins(treeId)) <= 1) {
    return { error: t('treeLastAdminBlocked') }
  }

  const { error } = await supabase
    .from('tree_members')
    .delete()
    .eq('tree_id', treeId)
    .eq('user_id', userId)

  if (error) {
    console.error('Failed to remove tree member:', error)
    return { error: t('treeMemberRemoveError') }
  }

  revalidatePath('/dashboard/trees')
  revalidateTrees()
  return { success: true }
}
