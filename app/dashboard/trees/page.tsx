import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import TreeManager from '@/components/TreeManager'
import { getServerTranslations } from '@/lib/i18n/server'
import type { TreeAssignableUser, TreeMemberInfo } from '@/types'
import { isMissingDatabaseFunction } from '@/utils/supabase/missingFunction'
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
  let assignableUsers: TreeAssignableUser[] = []
  let needsUpgrade = false
  if (!active.isLegacy && active.activeTreeId) {
    const supabase = await getSupabase()
    const [membersResult, assignableResult] = await Promise.all([
      supabase.rpc('get_tree_members', {
        p_tree_id: active.activeTreeId
      }),
      supabase.rpc('get_tree_assignable_users', {
        p_tree_id: active.activeTreeId
      })
    ])

    if (membersResult.error) {
      console.error('Error fetching tree members:', membersResult.error)
      if (isMissingDatabaseFunction(membersResult.error)) needsUpgrade = true
    } else {
      members = (membersResult.data ?? []) as TreeMemberInfo[]
    }

    if (assignableResult.error) {
      console.error(
        'Error fetching assignable tree accounts:',
        assignableResult.error
      )
      if (isMissingDatabaseFunction(assignableResult.error)) {
        needsUpgrade = true
      }
    } else {
      assignableUsers = (assignableResult.data ?? []) as TreeAssignableUser[]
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
          initialAssignableUsers={assignableUsers}
          needsUpgrade={needsUpgrade}
          isLegacy={active.isLegacy}
        />
      </div>
    </main>
  )
}
