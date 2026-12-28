import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import ShareManager from '@/components/ShareManager'
import { getServerTranslations } from '@/lib/i18n/server'
import { fetchAllRows } from '@/utils/supabase/fetchAll'
import { getSupabase } from '@/utils/supabase/queries'
import { getActiveTree } from '@/utils/tree/serverTree'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('shareTree') }
}

export default async function SharePage() {
  const [{ t }, active] = await Promise.all([
    getServerTranslations(),
    getActiveTree()
  ])

  if (!active.isTreeAdmin) {
    redirect('/dashboard')
  }

  const supabase = await getSupabase()

  let shares: Array<{
    id: string
    label: string | null
    root_person_id: string | null
    include_notes: boolean
    expires_at: string | null
    is_active: boolean
    created_at: string
    last_viewed_at: string | null
    view_count: number
  }> = []

  if (!active.isLegacy && active.activeTreeId) {
    const { data, error } = await supabase
      .from('tree_shares')
      .select(
        'id, label, root_person_id, include_notes, expires_at, is_active, created_at, last_viewed_at, view_count'
      )
      .eq('tree_id', active.activeTreeId)
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Error loading share links:', error)
    } else {
      shares = data ?? []
    }
  }

  let persons: Array<{
    id: string
    full_name: string
    birth_year: number | null
    generation: number | null
  }> = []
  if (!active.isLegacy) {
    const { data, error } = await fetchAllRows<{
      id: string
      full_name: string
      birth_year: number | null
      generation: number | null
    }>((from, to) =>
      supabase
        .from('persons')
        .select('id, full_name, birth_year, generation')
        .order('full_name')
        .order('id')
        .range(from, to)
    )
    if (error) {
      console.error('Error loading persons for share picker:', error)
    } else {
      persons = data
    }
  }

  return (
    <main className='relative flex w-full flex-1 flex-col overflow-auto bg-stone-50/50 pt-8'>
      <div className='relative z-10 mx-auto w-full max-w-5xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8'>
          <h1 className='title'>{t('shareTree')}</h1>
          <p className='mt-2 max-w-2xl text-sm text-stone-500'>
            {t('shareDescription')}
          </p>
        </div>
        <ShareManager
          initialShares={shares}
          persons={persons}
          treeName={active.tree?.name ?? ''}
          isLegacy={active.isLegacy}
        />
      </div>
    </main>
  )
}
