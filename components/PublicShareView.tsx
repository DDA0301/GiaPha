'use client'

import { Eye, Search, Users, X } from 'lucide-react'
import Link from 'next/link'
import { useId, useMemo, useState } from 'react'

import config from '@/app/config'
import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import PublicShareTree from '@/components/PublicShareTree'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'
import { formatLifeYears } from '@/utils/memberSearch'
import {
  buildPublicTreeForest,
  buildPublicTreeRelations,
  type PublicSharePerson,
  type PublicShareRelationship,
  type PublicTreeRelations
} from '@/utils/publicShareTree'
import { normalizeSearchText } from '@/utils/search'

export type { PublicSharePerson, PublicShareRelationship }

function PublicShareDetailDialog({
  person,
  relations,
  onClose
}: {
  person: PublicSharePerson
  relations: PublicTreeRelations<PublicSharePerson>
  onClose: () => void
}) {
  const { t } = useI18n()
  const titleId = useId()
  const dialogRef = useModalA11y(onClose)

  const namesFor = (ids: string[] | undefined) =>
    ids && ids.length > 0
      ? Array.from(new Set(ids))
          .map((id) => relations.byId.get(id)?.full_name)
          .filter((name): name is string => Boolean(name))
          .sort((a, b) => a.localeCompare(b, 'vi'))
          .join(', ')
      : ''

  const years = formatLifeYears(person)
  const gender =
    person.gender === 'male'
      ? t('male')
      : person.gender === 'female'
        ? t('female')
        : null
  const generation =
    person.generation != null
      ? t('advancedSearchGenerationOption', { generation: person.generation })
      : null
  const meta = [gender, years, generation].filter(Boolean).join(' · ')

  const spouseNames = namesFor(relations.spousesOf.get(person.id))
  const parentNames = namesFor(relations.parentsOf.get(person.id))
  const childNames = namesFor(relations.childrenOf.get(person.id))
  const hasRelations = Boolean(spouseNames || parentNames || childNames)

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className='items-center justify-center bg-stone-900/40 p-4 outline-none open:flex sm:p-6'>
      <button
        type='button'
        aria-label={t('close')}
        className='absolute inset-0 cursor-pointer'
        onClick={onClose}
      />

      <div className='relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-border bg-surface p-5 sm:p-6'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <h2
              id={titleId}
              className='font-serif text-xl font-semibold text-stone-800'>
              {person.full_name}
            </h2>
            {person.other_names && (
              <p className='mt-1 text-sm text-stone-500'>
                {person.other_names}
              </p>
            )}
          </div>
          <button
            type='button'
            data-autofocus
            onClick={onClose}
            aria-label={t('close')}
            title={t('close')}
            className='flex size-9 shrink-0 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700'>
            <X className='size-4' aria-hidden='true' />
          </button>
        </div>

        {person.is_in_law && (
          <span className='mt-2 inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-sm font-medium text-stone-600'>
            {t('inLaw')}
          </span>
        )}

        {meta && <p className='mt-2 text-sm text-stone-600'>{meta}</p>}

        {hasRelations && (
          <dl className='mt-4 space-y-1.5 border-t border-border pt-4 text-sm'>
            {spouseNames && (
              <div className='flex gap-1.5'>
                <dt className='shrink-0 text-stone-500'>
                  {t('publicShareSpouse')}:
                </dt>
                <dd className='text-stone-700'>{spouseNames}</dd>
              </div>
            )}
            {parentNames && (
              <div className='flex gap-1.5'>
                <dt className='shrink-0 text-stone-500'>
                  {t('publicShareParents')}:
                </dt>
                <dd className='text-stone-700'>{parentNames}</dd>
              </div>
            )}
            {childNames && (
              <div className='flex gap-1.5'>
                <dt className='shrink-0 text-stone-500'>
                  {t('publicShareChildren')}:
                </dt>
                <dd className='text-stone-700'>{childNames}</dd>
              </div>
            )}
          </dl>
        )}

        {person.note && (
          <p className='mt-4 border-t border-border pt-4 text-sm whitespace-pre-line text-stone-600'>
            {person.note}
          </p>
        )}
        {person.burial_place && (
          <p className='mt-3 text-sm text-stone-500'>
            {t('burialPlace')}: {person.burial_place}
          </p>
        )}
      </div>
    </dialog>
  )
}

export default function PublicShareView({
  treeName,
  treeDescription,
  shareLabel,
  rootPersonId,
  persons,
  relationships
}: {
  treeName: string
  treeDescription: string | null
  shareLabel: string | null
  rootPersonId: string | null
  persons: PublicSharePerson[]
  relationships: PublicShareRelationship[]
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const relations = useMemo(
    () => buildPublicTreeRelations(persons, relationships),
    [persons, relationships]
  )
  const forest = useMemo(
    () => buildPublicTreeForest(persons, relations),
    [persons, relations]
  )

  const keyword = normalizeSearchText(query)
  const filtered = useMemo(() => {
    if (!keyword) return []
    const matches = persons.filter((person) => {
      const text = normalizeSearchText(
        [person.full_name, person.other_names].filter(Boolean).join(' ')
      )
      return keyword.split(' ').every((word) => text.includes(word))
    })
    return matches.sort((a, b) => {
      const genA = a.generation ?? Number.POSITIVE_INFINITY
      const genB = b.generation ?? Number.POSITIVE_INFINITY
      if (genA !== genB) return genA - genB
      return (
        a.full_name.localeCompare(b.full_name, 'vi') || a.id.localeCompare(b.id)
      )
    })
  }, [persons, keyword])

  const rootName = rootPersonId
    ? (relations.byId.get(rootPersonId)?.full_name ?? null)
    : null
  const selectedPerson = selectedId
    ? (relations.byId.get(selectedId) ?? null)
    : null

  return (
    <div className='flex min-h-screen flex-col bg-neutral text-primary'>
      <header className='sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur-xl'>
        <div className='mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8'>
          <Link
            href='/'
            className='font-serif text-xl font-semibold text-stone-800 hover:text-amber-700'>
            {config.siteName}
          </Link>
          <div className='flex items-center gap-2'>
            <span className='hidden items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-600 sm:inline-flex'>
              <Eye className='size-3.5' />
              {t('publicShareReadOnly')}
            </span>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className='mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8'>
        <div className='mb-6'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='font-serif text-2xl font-semibold text-stone-800 sm:text-3xl'>
              {treeName}
            </h1>
            {shareLabel && (
              <span className='rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-medium text-amber-800'>
                {shareLabel}
              </span>
            )}
          </div>
          {treeDescription && (
            <p className='mt-2 max-w-2xl text-sm text-stone-600'>
              {treeDescription}
            </p>
          )}
          <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500'>
            <span className='inline-flex items-center gap-1.5'>
              <Users className='size-4' />
              {t('publicShareMembersCount', { count: persons.length })}
            </span>
            {rootName && (
              <span>{t('publicShareBranchNote', { name: rootName })}</span>
            )}
          </div>
          <p className='mt-1.5 text-sm text-stone-500'>
            {t('publicSharePrivacy')}
          </p>
        </div>

        <div className='relative mb-5 max-w-md'>
          <Search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400' />
          <input
            type='text'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('publicShareSearchPlaceholder')}
            className='input pl-9'
            aria-label={t('publicShareSearchPlaceholder')}
          />
        </div>

        {persons.length === 0 ? (
          <div className='card-feature p-10 text-center text-sm text-stone-500'>
            {t('publicShareNoResults')}
          </div>
        ) : keyword ? (
          filtered.length === 0 ? (
            <div className='card-feature p-10 text-center text-sm text-stone-500'>
              {t('publicShareNoResults')}
            </div>
          ) : (
            <div className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
              {filtered.map((person) => {
                const years = formatLifeYears(person)
                return (
                  <button
                    key={person.id}
                    type='button'
                    onClick={() => setSelectedId(person.id)}
                    className='group flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-tertiary hover:bg-amber-50/40'>
                    <span className='min-w-0'>
                      <span className='block truncate text-sm font-medium text-stone-800 transition-colors group-hover:text-amber-700'>
                        {person.full_name}
                      </span>
                      {person.other_names && (
                        <span className='mt-0.5 block truncate text-sm text-stone-500'>
                          {person.other_names}
                        </span>
                      )}
                    </span>
                    {years && (
                      <span className='shrink-0 text-sm text-stone-500'>
                        {years}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )
        ) : (
          <>
            <PublicShareTree
              forest={forest}
              onSelect={setSelectedId}
              ariaLabel={treeName}
            />
            <p className='mt-2 px-1 text-sm text-stone-500'>
              {t('publicShareTreeHint')}
            </p>
          </>
        )}
      </main>

      {selectedPerson && (
        <PublicShareDetailDialog
          person={selectedPerson}
          relations={relations}
          onClose={() => setSelectedId(null)}
        />
      )}

      <Footer className='mt-auto border-t border-stone-200 bg-white' />
    </div>
  )
}
