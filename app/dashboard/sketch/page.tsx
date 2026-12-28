import type { Metadata } from 'next'

import SketchStudio from '@/components/SketchStudio'
import { AvatarUrlProvider } from '@/context/AvatarUrlContext'
import { getServerTranslations } from '@/lib/i18n/server'
import type { Person } from '@/types'
import { NO_SIGNED_AVATAR_URLS } from '@/utils/avatar'
import { signAvatarUrls } from '@/utils/avatarSigning'
import { PERSON_LIST_COLUMNS } from '@/utils/personColumns'
import { fetchAllRowsOrThrow } from '@/utils/supabase/fetchAll'
import { getProfile, getSupabase } from '@/utils/supabase/queries'
import { getActiveTree } from '@/utils/tree/serverTree'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('sketchPageTitle') }
}

export default async function SketchPage() {
  const [{ t }, profile, active] = await Promise.all([
    getServerTranslations(),
    getProfile(),
    getActiveTree()
  ])
  const supabase = await getSupabase()

  const personsRes = await fetchAllRowsOrThrow((from, to) =>
    supabase
      .from('persons')
      .select(PERSON_LIST_COLUMNS)
      .order('birth_year', { ascending: true, nullsFirst: false })
      .order('id')
      .range(from, to)
  )
  const persons = (personsRes.data || []) as Person[]

  const signedAvatarUrls = profile?.is_active
    ? await signAvatarUrls(supabase, persons)
    : NO_SIGNED_AVATAR_URLS

  return (
    <main className='mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8'>
      <header className='max-w-3xl'>
        <h1 className='title'>{t('sketchPageTitle')}</h1>
        <p className='mt-2 text-sm leading-relaxed text-stone-600'>
          {t('sketchPageDescription')}
        </p>
      </header>

      <div className='mt-6'>
        <AvatarUrlProvider signedUrls={signedAvatarUrls}>
          <SketchStudio
            persons={persons}
            canEdit={active.canEdit}
            treeName={active.tree?.name ?? null}
          />
        </AvatarUrlProvider>
      </div>
    </main>
  )
}
