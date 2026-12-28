'use client'

import { AnimatePresence, m } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { useTree } from '@/components/TreeProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { createClient } from '@/utils/supabase/client'
import { TREE_SCOPED_TABLES } from '@/utils/supabase/treeScope'

const REFRESH_DEBOUNCE_MS = 700
const PILL_VISIBLE_MS = 2500

export default function RealtimeSync() {
  const { t } = useI18n()
  const router = useRouter()
  const { activeTreeId, isLegacy } = useTree()
  const [updated, setUpdated] = useState(false)
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!activeTreeId || isLegacy) return

    const supabase = createClient()
    const schedule = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => {
        router.refresh()
        setUpdated(true)
        if (hideTimer.current) clearTimeout(hideTimer.current)
        hideTimer.current = setTimeout(() => setUpdated(false), PILL_VISIBLE_MS)
      }, REFRESH_DEBOUNCE_MS)
    }

    const channel = supabase.channel(`tree-realtime-${activeTreeId}`)
    for (const table of TREE_SCOPED_TABLES) {
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `tree_id=eq.${activeTreeId}`
        },
        schedule
      )
    }
    channel.subscribe()

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      supabase.removeChannel(channel)
    }
  }, [activeTreeId, isLegacy, router])

  return (
    <AnimatePresence>
      {updated && (
        <m.div
          role='status'
          aria-live='polite'
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className='pointer-events-none fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full border border-border bg-surface/95 px-4 py-2 text-xs font-medium text-stone-600 shadow-lg backdrop-blur print:hidden'>
          <RefreshCw className='size-3.5 text-amber-700' />
          {t('realtimeUpdated')}
        </m.div>
      )}
    </AnimatePresence>
  )
}
