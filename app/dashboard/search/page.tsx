import type { Metadata } from 'next'

import AdvancedSearchClient from '@/components/AdvancedSearchClient'
import { AvatarUrlProvider } from '@/context/AvatarUrlContext'
import { getServerTranslations } from '@/lib/i18n/server'
import type { Person } from '@/types'
import { NO_SIGNED_AVATAR_URLS } from '@/utils/avatar'
import { signAvatarUrls } from '@/utils/avatarSigning'
import { listGenerations } from '@/utils/memberFilters'
import { fetchAllRows } from '@/utils/supabase/fetchAll'
import { getProfile, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('advancedSearch') }
}

export default async function SearchPage() {
  const [{ t }, profile] = await Promise.all([
    getServerTranslations(),
    getProfile()
  ])
  const supabase = await getSupabase()

  const { data, error } = await fetchAllRows<Person>((from, to) =>
    supabase
      .from('persons')
      .select('*')
      .order('full_name')
      .order('id')
      .range(from, to)
  )

  const persons = data ?? []
  const signedAvatarUrls = profile?.is_active
    ? await signAvatarUrls(supabase, persons)
    : NO_SIGNED_AVATAR_URLS

  return (
    <main className='relative flex w-full flex-1 flex-col overflow-auto bg-stone-50/50 pt-8'>
      <div className='relative z-10 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8'>
          <h1 className='title'>{t('advancedSearch')}</h1>
          <p className='mt-2 max-w-2xl text-sm text-stone-500'>
            {t('advancedSearchDescription')}
          </p>
        </div>
        <AvatarUrlProvider signedUrls={signedAvatarUrls}>
          <AdvancedSearchClient
            persons={persons}
            generations={listGenerations(persons)}
            loadError={error?.message ?? null}
          />
        </AvatarUrlProvider>
      </div>
    </main>
  )
}
