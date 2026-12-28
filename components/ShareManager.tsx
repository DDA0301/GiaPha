'use client'

import {
  Check,
  Clock,
  Copy,
  Eye,
  Link2,
  Plus,
  RefreshCcw,
  Share2,
  Trash2
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  createShareAction,
  deleteShareAction,
  updateShareActiveAction
} from '@/app/actions/share'
import { useI18n } from '@/lib/i18n/useI18n'
import { compareByGivenName } from '@/utils/givenName'

export interface ShareListItem {
  id: string
  label: string | null
  root_person_id: string | null
  include_notes: boolean
  expires_at: string | null
  is_active: boolean
  created_at: string
  last_viewed_at: string | null
  view_count: number
}

interface SharePersonOption {
  id: string
  full_name: string
  birth_year: number | null
  generation: number | null
}

interface ShareManagerProps {
  initialShares: ShareListItem[]
  persons: SharePersonOption[]
  treeName: string
  isLegacy: boolean
}

export default function ShareManager({
  initialShares,
  persons,
  treeName,
  isLegacy
}: ShareManagerProps) {
  const { t } = useI18n()
  const router = useRouter()
  const shares = initialShares
  const [now] = useState(() => Date.now())
  const [label, setLabel] = useState('')
  const [rootPersonId, setRootPersonId] = useState('')
  const [includeNotes, setIncludeNotes] = useState(false)
  const [expiresInput, setExpiresInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const sortedPersons = [...persons].sort(
    (a, b) =>
      compareByGivenName(a.full_name, b.full_name) || a.id.localeCompare(b.id)
  )
  const personName = (id: string | null) =>
    id ? (persons.find((person) => person.id === id)?.full_name ?? null) : null

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    setCreatedUrl(null)
    setCopied(false)
    try {
      let expiresAt: string | null = null
      if (expiresInput) {
        const parsed = new Date(expiresInput)
        if (Number.isNaN(parsed.getTime())) {
          setError(t('shareExpiryInvalid'))
          return
        }
        expiresAt = parsed.toISOString()
      }
      const result = await createShareAction({
        label,
        rootPersonId: rootPersonId || null,
        includeNotes,
        expiresAt
      })
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.token) {
        setCreatedUrl(`${window.location.origin}/share/${result.token}`)
      }
      setLabel('')
      setRootPersonId('')
      setIncludeNotes(false)
      setExpiresInput('')
      setNotice(t('shareCreated'))
      router.refresh()
    } catch (err) {
      console.error(err)
      setError(t('unexpectedError'))
    } finally {
      setBusy(false)
    }
  }

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setNotice(t('shareCopied'))
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error(err)
      setError(t('shareCopyError'))
    }
  }

  const handleToggle = async (share: ShareListItem) => {
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = await updateShareActiveAction(share.id, !share.is_active)
      if (result.error) {
        setError(result.error)
        return
      }
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (share: ShareListItem) => {
    if (busy) return
    if (!window.confirm(t('shareDeleteConfirm'))) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = await deleteShareAction(share.id)
      if (result.error) {
        setError(result.error)
        return
      }
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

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
          {t('shareUpgradeRequired')}
        </div>
      )}

      {createdUrl && (
        <section className='card-feature border-emerald-200 bg-emerald-50/50 p-5'>
          <div className='mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-800'>
            <Link2 className='size-4' />
            {t('shareLinkReady')}
          </div>
          <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
            <input
              readOnly
              value={createdUrl}
              onFocus={(e) => e.currentTarget.select()}
              className='input flex-1 font-mono text-xs'
              aria-label={t('shareLinkReady')}
            />
            <button
              type='button'
              onClick={() => handleCopy(createdUrl)}
              className='btn-primary flex items-center gap-1.5'>
              {copied ? (
                <Check className='size-4' />
              ) : (
                <Copy className='size-4' />
              )}
              {copied ? t('shareCopiedShort') : t('shareCopy')}
            </button>
          </div>
          <p className='mt-2 text-xs text-emerald-800/80'>
            {t('shareLinkWarning')}
          </p>
        </section>
      )}

      {!isLegacy && (
        <section className='card-feature p-6'>
          <div className='mb-4 flex items-center gap-2'>
            <Share2 className='size-5 text-amber-700' />
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('shareCreateTitle')}
            </h2>
          </div>
          <p className='mb-4 text-sm text-stone-500'>
            {t('shareCreateForTree', { name: treeName })}
          </p>
          <form onSubmit={handleCreate} className='space-y-4'>
            <div className='grid gap-4 md:grid-cols-2'>
              <label className='block text-sm'>
                <span className='mb-1.5 block font-medium text-stone-600'>
                  {t('shareLabel')}
                </span>
                <input
                  type='text'
                  maxLength={120}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={t('shareLabelPlaceholder')}
                  className='input'
                />
              </label>
              <label className='block text-sm'>
                <span className='mb-1.5 block font-medium text-stone-600'>
                  {t('shareRoot')}
                </span>
                <select
                  value={rootPersonId}
                  onChange={(e) => setRootPersonId(e.target.value)}
                  className='input'>
                  <option value=''>{t('shareRootWholeTree')}</option>
                  {sortedPersons.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.full_name}
                      {person.birth_year ? ` (${person.birth_year})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className='block text-sm'>
                <span className='mb-1.5 block font-medium text-stone-600'>
                  {t('shareExpiry')}
                </span>
                <input
                  type='datetime-local'
                  value={expiresInput}
                  onChange={(e) => setExpiresInput(e.target.value)}
                  className='input'
                />
                <span className='mt-1 block text-xs text-stone-500'>
                  {t('shareExpiryHint')}
                </span>
              </label>
              <div className='flex flex-col justify-center rounded-2xl border border-border bg-stone-50/50 p-4 text-sm'>
                <label className='flex cursor-pointer items-start gap-2.5'>
                  <input
                    type='checkbox'
                    checked={includeNotes}
                    onChange={(e) => setIncludeNotes(e.target.checked)}
                    className='mt-0.5 size-4 rounded border-stone-300 accent-amber-700'
                  />
                  <span>
                    <span className='block font-medium text-stone-700'>
                      {t('shareIncludeNotes')}
                    </span>
                    <span className='mt-0.5 block text-xs text-stone-500'>
                      {t('shareIncludeNotesHint')}
                    </span>
                  </span>
                </label>
              </div>
            </div>
            <p className='text-xs text-stone-500'>{t('sharePrivacyNote')}</p>
            <button
              type='submit'
              disabled={busy}
              className='btn-primary flex items-center gap-1.5 disabled:opacity-60'>
              <Plus className='size-4' />
              {busy ? t('loading') : t('shareCreateButton')}
            </button>
          </form>
        </section>
      )}

      {!isLegacy && (
        <section className='card-feature p-6'>
          <div className='mb-4 flex items-center gap-2'>
            <Share2 className='size-5 text-amber-700' />
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('shareExistingTitle')}
            </h2>
          </div>

          {shares.length === 0 ? (
            <p className='text-sm text-stone-500'>{t('shareEmpty')}</p>
          ) : (
            <ul className='space-y-3'>
              {shares.map((share) => {
                const expired =
                  !!share.expires_at &&
                  new Date(share.expires_at).getTime() <= now
                const rootName = personName(share.root_person_id)
                return (
                  <li
                    key={share.id}
                    className='flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 md:flex-row md:items-center md:justify-between'>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <p className='font-semibold text-stone-800'>
                          {share.label || t('shareUnnamed')}
                        </p>
                        {!share.is_active ? (
                          <span className='rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                            {t('shareRevoked')}
                          </span>
                        ) : expired ? (
                          <span className='rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800'>
                            {t('shareExpired')}
                          </span>
                        ) : (
                          <span className='rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800'>
                            {t('shareActive')}
                          </span>
                        )}
                        <span className='rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                          {share.include_notes
                            ? t('shareNotesIncluded')
                            : t('shareNotesHidden')}
                        </span>
                      </div>
                      <p className='mt-1 text-sm text-stone-500'>
                        {rootName
                          ? t('shareBranchOf', { name: rootName })
                          : t('shareRootWholeTree')}
                      </p>
                      <div className='mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500'>
                        <span className='inline-flex items-center gap-1'>
                          <Eye className='size-3.5' />
                          {t('shareViews', { count: share.view_count })}
                        </span>
                        {share.expires_at && (
                          <span className='inline-flex items-center gap-1'>
                            <Clock className='size-3.5' />
                            {t('shareExpiresAt', {
                              date: new Date(share.expires_at).toLocaleString()
                            })}
                          </span>
                        )}
                        {share.last_viewed_at && (
                          <span>
                            {t('shareLastViewed', {
                              date: new Date(
                                share.last_viewed_at
                              ).toLocaleString()
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className='flex flex-wrap items-center gap-2'>
                      <button
                        type='button'
                        disabled={busy}
                        onClick={() => handleToggle(share)}
                        className='btn flex items-center gap-1.5 disabled:opacity-60'>
                        <RefreshCcw className='size-4' />
                        {share.is_active
                          ? t('shareRevoke')
                          : t('shareReactivate')}
                      </button>
                      <button
                        type='button'
                        disabled={busy}
                        onClick={() => handleDelete(share)}
                        className='btn flex items-center gap-1.5 text-red-600 hover:bg-red-50 disabled:opacity-60'>
                        <Trash2 className='size-4' />
                        {t('delete')}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
