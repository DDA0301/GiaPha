import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import TreeManager from '@/components/TreeManager'
import { getServerTranslations } from '@/lib/i18n/server'
import type { TreeMemberInfo } from '@/types'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'
import { getActiveTree } from '@/utils/tree/serverTree'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('manageTrees') }
}

export default async function TreesPage() {
  const [{ t }, active, isGlobalAdmin] = await Promise.all([
    getServerTranslations(),
    getActiveTree(),
    getIsAdmin()
  ])

  if (!active.isTreeAdmin && !isGlobalAdmin) {
    redirect('/dashboard')
  }

  let members: TreeMemberInfo[] = []
  if (!active.isLegacy && active.activeTreeId) {
    const supabase = await getSupabase()
    const { data, error } = await supabase.rpc('get_tree_members', {
      p_tree_id: active.activeTreeId
    })
    if (error) {
      console.error('Error fetching tree members:', error)
    } else {
      members = (data ?? []) as TreeMemberInfo[]
    }
  }

  return (
    <main className='relative flex w-full flex-1 flex-col overflow-auto bg-stone-50/50 pt-8'>
      <div className='relative z-10 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8 flex flex-col items-start justify-between sm:flex-row sm:items-center'>
          <div>
            <h1 className='title'>{t('manageTrees')}</h1>
            <p className='mt-2 max-w-2xl text-sm text-stone-500'>
              {t('manageTreesDescription')}
            </p>
          </div>
        </div>

        <TreeManager
          initialTrees={active.trees}
          activeTreeId={active.activeTreeId}
          isGlobalAdmin={isGlobalAdmin}
          initialMembers={members}
          isLegacy={active.isLegacy}
        />
      </div>
    </main>
  )
}
