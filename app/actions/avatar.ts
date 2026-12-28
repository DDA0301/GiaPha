'use server'

import { revalidatePath } from 'next/cache'

import { getServerTranslations } from '@/lib/i18n/server'
import { getAvatarStoragePath } from '@/utils/avatar'
import { readImageType } from '@/utils/imageUpload'
import { getAdminSupabase } from '@/utils/supabase/admin'
import { getSupabase, getUser } from '@/utils/supabase/queries'
import { getActiveTree } from '@/utils/tree/serverTree'
import { isUuid } from '@/utils/uuid'

export interface ApplySketchAvatarResult {
  success?: boolean
  error?: string
  avatarUrl?: string
}

const MAX_SKETCH_BYTES = 5 * 1024 * 1024

export async function applySketchAvatarAction(
  formData: FormData
): Promise<ApplySketchAvatarResult> {
  const [{ t }, user] = await Promise.all([getServerTranslations(), getUser()])
  if (!user) return { error: t('sketchApplyAccessDenied') }

  const file = formData.get('file')
  const personId = formData.get('personId')
  if (!(file instanceof File)) {
    return { error: t('sketchErrorMissingImage') }
  }
  if (typeof personId !== 'string' || !isUuid(personId)) {
    return { error: t('invalidProfile') }
  }

  const [active, supabase] = await Promise.all([getActiveTree(), getSupabase()])
  if (!active.canEdit) {
    return { error: t('memberEditAccessDenied') }
  }

  if (!file.size || file.size > MAX_SKETCH_BYTES) {
    return { error: t('sketchErrorImageTooLarge') }
  }
  const type = await readImageType(file)
  if (type !== 'image/png') {
    return { error: t('sketchErrorNotPng') }
  }

  const { data: person, error: personError } = await supabase
    .from('persons')
    .select('id, full_name, avatar_url')
    .eq('id', personId)
    .maybeSingle()
  if (personError) {
    console.error('Failed to read person for sketch avatar:', personError)
    return { error: t('sketchApplyError') }
  }
  if (!person) return { error: t('invalidProfile') }

  const oldPath = getAvatarStoragePath(
    (person as { avatar_url?: string | null }).avatar_url
  )
  const filePath = `${personId}_sketch_${Date.now()}.png`

  try {
    // Storage bucket policies only cover the legacy global editor role, so the
    // file is written with the service client after the tree permission check
    // above and the person update below still runs under the user's RLS.
    const admin = getAdminSupabase()
    const { error: uploadError } = await admin.storage
      .from('avatars')
      .upload(filePath, file, { upsert: false, contentType: 'image/png' })
    if (uploadError) {
      console.error('Failed to upload sketch avatar:', uploadError)
      return { error: t('sketchApplyError') }
    }

    const { data: updated, error: updateError } = await supabase
      .from('persons')
      .update({ avatar_url: filePath })
      .eq('id', personId)
      .select('id')
    if (updateError || !updated || updated.length === 0) {
      console.error('Failed to attach sketch avatar:', updateError)
      const { error: cleanupError } = await admin.storage
        .from('avatars')
        .remove([filePath])
      if (cleanupError) {
        console.error(
          'Failed to remove unattached sketch avatar:',
          cleanupError
        )
      }
      return { error: t('sketchApplyError') }
    }

    if (oldPath && oldPath !== filePath) {
      const { error: removeError } = await admin.storage
        .from('avatars')
        .remove([oldPath])
      if (removeError) {
        console.error('Failed to remove previous avatar:', removeError)
      }
    }
  } catch (err) {
    console.error('Unexpected sketch avatar error:', err)
    return { error: t('sketchApplyError') }
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/members')
  revalidatePath('/dashboard/search')
  revalidatePath('/dashboard/gallery')
  revalidatePath('/dashboard/sketch')
  return { success: true, avatarUrl: filePath }
}
