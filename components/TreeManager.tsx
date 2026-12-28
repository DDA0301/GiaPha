'use client'

import {
  Check,
  FolderTree,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  addTreeMemberAction,
  createTreeAction,
  deleteTreeAction,
  removeTreeMemberAction,
  renameTreeAction,
  switchTreeAction,
  updateTreeMemberRoleAction
} from '@/app/actions/trees'
import { useI18n } from '@/lib/i18n/useI18n'
import type {
  AccessibleTree,
  TreeAssignableUser,
  TreeMemberInfo,
  TreeRole
} from '@/types'

interface TreeManagerProps {
  initialTrees: AccessibleTree[]
  activeTreeId: string | null
  isGlobalAdmin: boolean
  initialMembers: TreeMemberInfo[]
  initialAssignableUsers: TreeAssignableUser[]
  needsUpgrade: boolean
  isLegacy: boolean
}

const ROLE_KEYS: Record<TreeRole, string> = {
  admin: 'treeRoleAdmin',
  editor: 'treeRoleEditor',
  member: 'treeRoleMember'
}

export default function TreeManager({
  initialTrees,
  activeTreeId,
  isGlobalAdmin,
  initialMembers,
  initialAssignableUsers,
  needsUpgrade,
  isLegacy
}: TreeManagerProps) {
  const { t } = useI18n()
  const router = useRouter()
  const trees = initialTrees
  const members = initialMembers
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [newName, setNewName] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [memberRole, setMemberRole] = useState<TreeRole>('member')

  const activeTree = trees.find((tree) => tree.id === activeTreeId) ?? null
  const assignableUsers = initialAssignableUsers.filter(
    (user) => !members.some((member) => member.user_id === user.user_id)
  )
  const validSelectedUserId = assignableUsers.some(
    (user) => user.user_id === selectedUserId
  )
    ? selectedUserId
    : ''

  const run = async (
    action: () => Promise<{ error?: string; success?: boolean }>,
    successKey?: string
  ): Promise<boolean> => {
    if (busy) return false
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = await action()
      if (result.error) {
        setError(result.error)
        return false
      }
      if (successKey) setNotice(t(successKey as never))
      return true
    } catch (err) {
      console.error(err)
      setError(t('unexpectedError'))
      return false
    } finally {
      setBusy(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await run(
      () => createTreeAction(newName, newDescription),
      'treeCreated'
    )
    if (ok) {
      setNewName('')
      setNewDescription('')
      router.refresh()
    }
  }

  const handleSwitch = async (treeId: string) => {
    const ok = await run(() => switchTreeAction(treeId))
    if (ok) router.refresh()
  }

  const handleRename = async (treeId: string) => {
    const ok = await run(() => renameTreeAction(treeId, renameValue))
    if (ok) {
      setRenameId(null)
      setRenameValue('')
      router.refresh()
    }
  }

  const handleDelete = async (tree: AccessibleTree) => {
    if (!window.confirm(t('treeDeleteConfirm', { name: tree.name }))) return
    const ok = await run(() => deleteTreeAction(tree.id))
    if (ok) router.refresh()
  }

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTreeId || !validSelectedUserId) return
    const ok = await run(
      () => addTreeMemberAction(activeTreeId, validSelectedUserId, memberRole),
      'treeMemberAdded'
    )
    if (ok) {
      setSelectedUserId('')
      router.refresh()
    }
  }

  const handleRoleChange = async (userId: string, role: TreeRole) => {
    if (!activeTreeId) return
    const ok = await run(() =>
      updateTreeMemberRoleAction(activeTreeId, userId, role)
    )
    if (ok) router.refresh()
  }

  const handleRemoveMember = async (member: TreeMemberInfo) => {
    if (!activeTreeId) return
    if (
      !window.confirm(t('treeMemberRemoveConfirm', { email: member.email }))
    ) {
      return
    }
    const ok = await run(() =>
      removeTreeMemberAction(activeTreeId, member.user_id)
    )
    if (ok) router.refresh()
  }

  const roleLabel = (role: TreeRole) => t(ROLE_KEYS[role] as never)

  return (
    <div className='space-y-8'>
      {error && (
        <div
          role='alert'
          className='rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600'>
          {error}
        </div>
      )}
      {notice && (
        <div
          role='status'
          className='rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700'>
          {notice}
        </div>
      )}

      {isLegacy && (
        <div className='rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800'>
          {t('treesUpgradeRequired')}
        </div>
      )}

      {needsUpgrade && (
        <div className='rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800'>
          <p>{t('treeMemberUpgradeRequired')}</p>
          {isGlobalAdmin && (
            <Link href='/dashboard/upgrade' className='btn mt-3 inline-flex'>
              {t('upgrade')}
            </Link>
          )}
        </div>
      )}

      <section className='card-feature p-6'>
        <div className='mb-4 flex items-center gap-2'>
          <FolderTree className='size-5 text-amber-700' />
          <h2 className='font-serif text-xl font-semibold text-stone-800'>
            {t('myTrees')}
          </h2>
        </div>

        {trees.length === 0 ? (
          <p className='text-sm text-stone-500'>{t('treeEmpty')}</p>
        ) : (
          <ul className='space-y-3'>
            {trees.map((tree) => {
              const active = tree.id === activeTreeId
              const renaming = renameId === tree.id
              return (
                <li
                  key={tree.id}
                  className={`flex flex-col gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    active
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-border bg-surface'
                  }`}>
                  <div className='min-w-0 flex-1'>
                    {renaming ? (
                      <div className='flex flex-wrap items-center gap-2'>
                        <input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          maxLength={120}
                          className='input max-w-xs'
                          aria-label={t('treeName')}
                        />
                        <button
                          type='button'
                          disabled={busy}
                          onClick={() => handleRename(tree.id)}
                          className='btn flex items-center gap-1.5'
                          aria-label={t('save')}>
                          <Check className='size-4' />
                          {t('save')}
                        </button>
                        <button
                          type='button'
                          onClick={() => setRenameId(null)}
                          className='btn flex items-center gap-1.5'>
                          <X className='size-4' />
                          {t('cancel')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className='flex flex-wrap items-center gap-2'>
                          <p className='font-semibold text-stone-800'>
                            {tree.name}
                          </p>
                          {active && (
                            <span className='rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800'>
                              {t('treeActiveBadge')}
                            </span>
                          )}
                          <span className='rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                            {roleLabel(tree.role)}
                          </span>
                        </div>
                        {tree.description && (
                          <p className='mt-1 text-sm text-stone-500'>
                            {tree.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {!renaming && (
                    <div className='flex flex-wrap items-center gap-2'>
                      {!active && (
                        <button
                          type='button'
                          disabled={busy}
                          onClick={() => handleSwitch(tree.id)}
                          className='btn'>
                          {t('treeSwitch')}
                        </button>
                      )}
                      {tree.role === 'admin' && (
                        <button
                          type='button'
                          disabled={busy}
                          onClick={() => {
                            setRenameId(tree.id)
                            setRenameValue(tree.name)
                          }}
                          className='btn flex items-center gap-1.5'>
                          <Pencil className='size-4' />
                          {t('treeRename')}
                        </button>
                      )}
                      {isGlobalAdmin && trees.length > 1 && (
                        <button
                          type='button'
                          disabled={busy}
                          onClick={() => handleDelete(tree)}
                          className='btn flex items-center gap-1.5 text-red-600 hover:bg-red-50'>
                          <Trash2 className='size-4' />
                          {t('delete')}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {isGlobalAdmin && !isLegacy && (
          <form
            onSubmit={handleCreate}
            className='mt-6 space-y-3 rounded-2xl border border-dashed border-stone-300 p-4'>
            <div className='flex items-center gap-2 text-sm font-medium text-stone-700'>
              <Plus className='size-4' />
              {t('treeCreateTitle')}
            </div>
            <div className='grid gap-3 sm:grid-cols-2'>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                maxLength={120}
                placeholder={t('treeNamePlaceholder')}
                className='input'
                aria-label={t('treeName')}
              />
              <input
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder={t('treeDescriptionPlaceholder')}
                className='input'
                aria-label={t('treeDescription')}
              />
            </div>
            <button
              type='submit'
              disabled={busy || !newName.trim()}
              className='btn-primary flex items-center gap-1.5 disabled:opacity-60'>
              <Plus className='size-4' />
              {t('treeCreateButton')}
            </button>
          </form>
        )}
      </section>

      {activeTree && !isLegacy && (
        <section className='card-feature p-6'>
          <div className='mb-4 flex items-center gap-2'>
            <Users className='size-5 text-amber-700' />
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('treeMembersTitle', { name: activeTree.name })}
            </h2>
          </div>
          <p className='mb-4 text-sm text-stone-500'>
            {t('treeMembersDescription')}
          </p>

          {!needsUpgrade &&
            (assignableUsers.length > 0 ? (
              <form
                onSubmit={handleAddMember}
                className='mb-5 flex flex-col gap-2 sm:flex-row'>
                <select
                  value={validSelectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  required
                  className='input flex-1'
                  aria-label={t('treeMemberAccount')}>
                  <option value='' disabled>
                    {t('treeMemberSelectPlaceholder')}
                  </option>
                  {assignableUsers.map((user) => (
                    <option key={user.user_id} value={user.user_id}>
                      {user.email}
                    </option>
                  ))}
                </select>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as TreeRole)}
                  className='input sm:w-40'
                  aria-label={t('treeMemberRole')}>
                  <option value='member'>{t('treeRoleMember')}</option>
                  <option value='editor'>{t('treeRoleEditor')}</option>
                  <option value='admin'>{t('treeRoleAdmin')}</option>
                </select>
                <button
                  type='submit'
                  disabled={busy || !validSelectedUserId}
                  className='btn-primary flex items-center justify-center gap-1.5 disabled:opacity-60'>
                  <UserPlus className='size-4' />
                  {t('treeMemberAdd')}
                </button>
              </form>
            ) : (
              <p className='mb-5 rounded-xl border border-dashed border-stone-300 p-4 text-sm text-stone-500'>
                {t('treeMemberNoApprovedAccounts')}
              </p>
            ))}

          {members.length === 0 ? (
            <p className='text-sm text-stone-500'>{t('treeMembersEmpty')}</p>
          ) : (
            <ul className='space-y-2'>
              {members.map((member) => (
                <li
                  key={member.user_id}
                  className='flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between'>
                  <span className='truncate text-sm font-medium text-stone-700'>
                    {member.email}
                  </span>
                  <div className='flex items-center gap-2'>
                    <select
                      value={member.role}
                      disabled={busy}
                      onChange={(e) =>
                        handleRoleChange(
                          member.user_id,
                          e.target.value as TreeRole
                        )
                      }
                      className='input py-1.5 text-sm'
                      aria-label={t('treeMemberRole')}>
                      <option value='member'>{t('treeRoleMember')}</option>
                      <option value='editor'>{t('treeRoleEditor')}</option>
                      <option value='admin'>{t('treeRoleAdmin')}</option>
                    </select>
                    <button
                      type='button'
                      disabled={busy}
                      onClick={() => handleRemoveMember(member)}
                      className='btn flex items-center gap-1.5 text-red-600 hover:bg-red-50'
                      aria-label={t('treeMemberRemove')}>
                      <Trash2 className='size-4' />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
