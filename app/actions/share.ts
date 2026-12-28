'use server'

import { revalidatePath } from 'next/cache'

import { getServerTranslations } from '@/lib/i18n/server'
import { generateShareToken } from '@/utils/share'
import { getSupabase, getUser } from '@/utils/supabase/queries'
import { getActiveTree } from '@/utils/tree/serverTree'
import { isUuid } from '@/utils/uuid'

export interface ShareActionResult {
  success?: boolean
  error?: string
  token?: string
  shareId?: string
}

export interface CreateShareInput {
  label: string
  rootPersonId: string | null
  includeNotes: boolean
  expiresAt: string | null
}

const MAX_LABEL_LENGTH = 120

async function requireActiveTreeAdmin() {
  const [{ t }, active, user] = await Promise.all([
    getServerTranslations(),
    getActiveTree(),
    getUser()
  ])
  return { t, active, user }
}

export async function createShareAction(
  input: CreateShareInput
): Promise<ShareActionResult> {
  const { t, active, user } = await requireActiveTreeAdmin()
  if (!user) return { error: t('shareAccessDenied') }
  if (active.isLegacy) return { error: t('shareUpgradeRequired') }
  if (!active.isTreeAdmin || !active.activeTreeId) {
    return { error: t('shareAccessDenied') }
  }

  const label = input.label.trim()
  if (label.length > MAX_LABEL_LENGTH) {
    return { error: t('shareLabelTooLong') }
  }

  const supabase = await getSupabase()

  let rootPersonId: string | null = null
  if (input.rootPersonId) {
    if (!isUuid(input.rootPersonId)) {
      return { error: t('shareRootNotFound') }
    }
    const { data: root, error: rootError } = await supabase
      .from('persons')
      .select('id')
      .eq('id', input.rootPersonId)
      .maybeSingle()
    if (rootError) {
      console.error('Failed to check share root person:', rootError)
      return { error: t('shareCreateError') }
    }
    if (!root) return { error: t('shareRootNotFound') }
    rootPersonId = input.rootPersonId
  }

  let expiresAt: string | null = null
  if (input.expiresAt) {
    const parsed = new Date(input.expiresAt)
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      return { error: t('shareExpiryInvalid') }
    }
    expiresAt = parsed.toISOString()
  }

  const { token, tokenHash } = generateShareToken()
  const { data, error } = await supabase
    .from('tree_shares')
    .insert({
      tree_id: active.activeTreeId,
      label: label || null,
      token_hash: tokenHash,
      root_person_id: rootPersonId,
      include_notes: input.includeNotes,
      expires_at: expiresAt,
      is_active: true,
      created_by: user.id
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('Failed to create share link:', error)
    return { error: t('shareCreateError') }
  }

  revalidatePath('/dashboard/share')
  return { success: true, token, shareId: data.id as string }
}

export async function updateShareActiveAction(
  shareId: string,
  isActive: boolean
): Promise<ShareActionResult> {
  const { t, active } = await requireActiveTreeAdmin()
  if (active.isLegacy) return { error: t('shareUpgradeRequired') }
  if (!active.isTreeAdmin || !active.activeTreeId || !isUuid(shareId)) {
    return { error: t('shareAccessDenied') }
  }

  const supabase = await getSupabase()
  const { error } = await supabase
    .from('tree_shares')
    .update({ is_active: isActive })
    .eq('id', shareId)
    .eq('tree_id', active.activeTreeId)

  if (error) {
    console.error('Failed to update share link:', error)
    return { error: t('shareUpdateError') }
  }

  revalidatePath('/dashboard/share')
  return { success: true }
}

export async function deleteShareAction(
  shareId: string
): Promise<ShareActionResult> {
  const { t, active } = await requireActiveTreeAdmin()
  if (active.isLegacy) return { error: t('shareUpgradeRequired') }
  if (!active.isTreeAdmin || !active.activeTreeId || !isUuid(shareId)) {
    return { error: t('shareAccessDenied') }
  }

  const supabase = await getSupabase()
  const { error } = await supabase
    .from('tree_shares')
    .delete()
    .eq('id', shareId)
    .eq('tree_id', active.activeTreeId)

  if (error) {
    console.error('Failed to delete share link:', error)
    return { error: t('shareDeleteError') }
  }

  revalidatePath('/dashboard/share')
  return { success: true }
}
