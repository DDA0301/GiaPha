'use client'

import { AnimatePresence, m } from 'framer-motion'
import { Check, ChevronDown, FolderTree, Settings2, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { switchTreeAction } from '@/app/actions/trees'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'

import { useTree } from './TreeProvider'
import { useUser } from './UserProvider'

export default function TreeSwitcher() {
  const { trees, activeTree, activeTreeId, isTreeAdmin } = useTree()
  const { isAdmin } = useUser()
  const { t } = useI18n()
  const router = useRouter()
  const [switching, setSwitching] = useState<string | null>(null)
  const {
    isOpen,
    close,
    toggle,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu()

  if (trees.length === 0) return null

  const handleSwitch = async (treeId: string) => {
    if (treeId === activeTreeId || switching) {
      close()
      return
    }
    setSwitching(treeId)
    try {
      const result = await switchTreeAction(treeId)
      if (!result.error) {
        close()
        router.refresh()
      }
    } finally {
      setSwitching(null)
    }
  }

  return (
    <div className='relative' ref={containerRef}>
      <button
        type='button'
        ref={buttonRef}
        {...buttonProps}
        aria-label={t('treeSwitcher')}
        onClick={toggle}
        className='flex max-w-44 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-stone-700 transition-colors duration-200 hover:border-stone-300 hover:bg-stone-50'>
        <FolderTree className='size-4 shrink-0 text-amber-700' />
        <span className='truncate'>
          {activeTree?.name ?? t('treeSwitcher')}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-stone-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className='absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-3xl border border-border bg-surface py-2'>
            <div className='border-b border-stone-100 bg-stone-50/50 px-4 py-3'>
              <p className='mb-0.5 text-sm font-medium text-stone-500'>
                {t('myTrees')}
              </p>
              <p className='text-xs text-stone-500'>{t('treeSwitcherHint')}</p>
            </div>
            <div className='max-h-72 overflow-y-auto py-1'>
              {trees.map((tree) => {
                const active = tree.id === activeTreeId
                return (
                  <button
                    key={tree.id}
                    type='button'
                    disabled={switching !== null}
                    onClick={() => handleSwitch(tree.id)}
                    className='flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-stone-700 transition-colors hover:bg-amber-50 hover:text-amber-700 disabled:opacity-60'>
                    <span className='flex size-4 shrink-0 items-center justify-center'>
                      {active && <Check className='size-4 text-amber-700' />}
                    </span>
                    <span className='min-w-0 flex-1 truncate'>{tree.name}</span>
                    <span className='shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                      {tree.role === 'admin'
                        ? t('treeRoleAdmin')
                        : tree.role === 'editor'
                          ? t('treeRoleEditor')
                          : t('treeRoleMember')}
                    </span>
                  </button>
                )
              })}
            </div>
            {(isTreeAdmin || isAdmin) && (
              <>
                <div className='mx-4 my-1 h-px bg-stone-100' />
                {isTreeAdmin && (
                  <Link
                    href='/dashboard/trees'
                    onClick={close}
                    className='flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-rose-50 hover:text-rose-700'>
                    <Settings2 className='size-4' />
                    {t('manageTrees')}
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href='/dashboard/users'
                    onClick={close}
                    className='flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-rose-50 hover:text-rose-700'>
                    <Users className='size-4' />
                    {t('manageUsers')}
                  </Link>
                )}
              </>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
