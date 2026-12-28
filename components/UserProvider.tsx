'use client'

import { SupabaseClient, User } from '@supabase/supabase-js'
import { createContext, ReactNode, useContext, useMemo } from 'react'

import { Profile, TreeRole } from '@/types'
import { createClient } from '@/utils/supabase/client'

interface UserState {
  user: User | null
  profile: Profile | null
  isAdmin: boolean
  isEditor: boolean
  treeRole: TreeRole | null
  supabase: SupabaseClient
}

const UserContext = createContext<UserState | undefined>(undefined)

export function UserProvider({
  children,
  user,
  profile,
  treeRole = null,
  isLegacy = false
}: {
  children: ReactNode
  user: User | null
  profile: Profile | null
  treeRole?: TreeRole | null
  isLegacy?: boolean
}) {
  const supabase = useMemo(() => createClient(), [])
  const isActive = profile?.is_active === true
  const isAdmin = isActive && profile?.role === 'admin'
  const globalEditor = isActive && (profile?.role === 'editor' || isAdmin)
  const treeEditor = treeRole === 'admin' || treeRole === 'editor'
  const isEditor = isLegacy ? globalEditor : treeEditor

  const value = useMemo(
    () => ({ user, profile, isAdmin, isEditor, treeRole, supabase }),
    [user, profile, isAdmin, isEditor, treeRole, supabase]
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
