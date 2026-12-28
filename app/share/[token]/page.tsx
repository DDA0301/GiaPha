import { createClient as createPublicClient } from '@supabase/supabase-js'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import PublicShareView, {
  type PublicSharePerson,
  type PublicShareRelationship
} from '@/components/PublicShareView'
import { getServerTranslations } from '@/lib/i18n/server'
import { filterBranch } from '@/utils/branchExport'
import { hashShareToken, isValidShareToken } from '@/utils/share'
import {
  supabaseUrl as readSupabaseUrl,
  supabasePublishableKey
} from '@/utils/supabase/env'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return {
    title: t('publicShareTitle'),
    robots: { index: false, follow: false }
  }
}

interface SharePayload {
  share?: {
    label?: string | null
    include_notes?: boolean
    root_person_id?: string | null
  }
  tree?: {
    name?: string
    description?: string | null
  }
  persons?: PublicSharePerson[]
  relationships?: PublicShareRelationship[]
}

export default async function PublicSharePage({
  params
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  if (!isValidShareToken(token)) notFound()

  const url = readSupabaseUrl()
  const key = supabasePublishableKey()
  if (!url || !key) notFound()

  const supabase = createPublicClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  const { data, error } = await supabase.rpc('get_public_share', {
    p_token_hash: hashShareToken(token)
  })
  if (error || !data || typeof data !== 'object') notFound()

  const payload = data as SharePayload
  if (
    !payload.tree?.name ||
    !Array.isArray(payload.persons) ||
    !Array.isArray(payload.relationships)
  ) {
    notFound()
  }

  const branch = filterBranch(
    {
      persons: payload.persons,
      relationships: payload.relationships,
      details: []
    },
    payload.share?.root_person_id ?? null
  )

  return (
    <PublicShareView
      treeName={payload.tree.name}
      treeDescription={payload.tree.description ?? null}
      shareLabel={payload.share?.label ?? null}
      rootPersonId={payload.share?.root_person_id ?? null}
      persons={branch.persons}
      relationships={branch.relationships}
    />
  )
}
