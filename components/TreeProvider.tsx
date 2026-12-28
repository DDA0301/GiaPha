'use client'

import { createContext, ReactNode, useContext, useMemo } from 'react'

import type { AccessibleTree, TreeRole } from '@/types'

interface TreeState {
  trees: AccessibleTree[]
  activeTreeId: string | null
  activeTree: AccessibleTree | null
  role: TreeRole | null
  isTreeAdmin: boolean
  canEdit: boolean
  isLegacy: boolean
}

const TreeContext = createContext<TreeState | undefined>(undefined)

export function TreeProvider({
  children,
  trees,
  activeTreeId,
  role,
  isTreeAdmin,
  canEdit,
  isLegacy
}: {
  children: ReactNode
  trees: AccessibleTree[]
  activeTreeId: string | null
  role: TreeRole | null
  isTreeAdmin: boolean
  canEdit: boolean
  isLegacy: boolean
}) {
  const activeTree = useMemo(
    () => trees.find((tree) => tree.id === activeTreeId) ?? null,
    [trees, activeTreeId]
  )

  const value = useMemo(
    () => ({
      trees,
      activeTreeId,
      activeTree,
      role,
      isTreeAdmin,
      canEdit,
      isLegacy
    }),
    [trees, activeTreeId, activeTree, role, isTreeAdmin, canEdit, isLegacy]
  )

  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>
}

export function useTree() {
  const context = useContext(TreeContext)
  if (context === undefined) {
    throw new Error('useTree must be used within a TreeProvider')
  }
  return context
}
