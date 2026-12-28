'use client'

import { ChevronRight, RotateCcw, Search, Users } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import DefaultAvatar from '@/components/DefaultAvatar'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useI18n } from '@/lib/i18n/useI18n'
import type { Person } from '@/types'
import {
  filterAndSortPersons,
  type AdvancedSearchSort,
  type GenderFilter,
  type LifeStatusFilter,
  type YesNoFilter
} from '@/utils/advancedSearch'

const PAGE_SIZE = 50

const EMPTY_CRITERIA: FormCriteria = {
  keyword: '',
  gender: '',
  birthFrom: '',
  birthTo: '',
  deathFrom: '',
  deathTo: '',
  generation: '',
  lifeStatus: '',
  inLaw: '',
  hasAvatar: ''
}

interface FormCriteria {
  keyword: string
  gender: GenderFilter
  birthFrom: string
  birthTo: string
  deathFrom: string
  deathTo: string
  generation: string
  lifeStatus: LifeStatusFilter
  inLaw: YesNoFilter
  hasAvatar: YesNoFilter
}

function ResultAvatar({ person }: { person: Person }) {
  const avatarUrl = useAvatarUrl()
  const url = avatarUrl(person.avatar_url)
  return (
    <div className='flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-100 ring-1 ring-stone-200'>
      {url ? (
        <Image
          unoptimized
          src={url}
          alt={person.full_name}
          width={48}
          height={48}
          className='h-full w-full object-cover'
        />
      ) : (
        <DefaultAvatar gender={person.gender} size={48} />
      )}
    </div>
  )
}

export default function AdvancedSearchClient({
  persons,
  generations,
  loadError
}: {
  persons: Person[]
  generations: number[]
  loadError: string | null
}) {
  const { t } = useI18n()
  const [criteria, setCriteria] = useState(EMPTY_CRITERIA)
  const [sort, setSort] = useState<AdvancedSearchSort>('name')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const results = useMemo(
    () => filterAndSortPersons(persons, criteria, sort),
    [persons, criteria, sort]
  )

  const update = <K extends keyof FormCriteria>(
    key: K,
    value: FormCriteria[K]
  ) => {
    setCriteria((prev) => ({ ...prev, [key]: value }))
    setVisible(PAGE_SIZE)
  }

  const changeSort = (next: AdvancedSearchSort) => {
    setSort(next)
    setVisible(PAGE_SIZE)
  }

  const hasFilters =
    sort !== 'name' ||
    (Object.keys(criteria) as Array<keyof FormCriteria>).some(
      (key) => criteria[key] !== ''
    )

  const reset = () => {
    setCriteria(EMPTY_CRITERIA)
    setSort('name')
    setVisible(PAGE_SIZE)
  }

  const metaLine = (person: Person) => {
    const parts: string[] = []
    if (person.gender === 'male') parts.push(t('male'))
    else if (person.gender === 'female') parts.push(t('female'))
    if (person.birth_year)
      parts.push(t('advancedSearchBorn', { year: person.birth_year }))
    if (person.death_year)
      parts.push(t('advancedSearchDied', { year: person.death_year }))
    if (person.generation != null)
      parts.push(
        t('advancedSearchGenerationShort', { generation: person.generation })
      )
    return parts.join(' · ')
  }

  return (
    <div className='space-y-6'>
      {loadError && (
        <div
          role='alert'
          className='rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600'>
          {t('advancedSearchLoadError', { error: loadError })}
        </div>
      )}

      <section className='card-feature p-6'>
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          <label className='block text-sm md:col-span-2 lg:col-span-3'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchKeyword')}
            </span>
            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400' />
              <input
                type='text'
                value={criteria.keyword}
                onChange={(e) => update('keyword', e.target.value)}
                placeholder={t('advancedSearchKeywordPlaceholder')}
                className='input pl-9'
              />
            </div>
          </label>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchGender')}
            </span>
            <select
              value={criteria.gender}
              onChange={(e) => update('gender', e.target.value as GenderFilter)}
              className='input'>
              <option value=''>{t('advancedSearchAll')}</option>
              <option value='male'>{t('male')}</option>
              <option value='female'>{t('female')}</option>
              <option value='other'>{t('other')}</option>
            </select>
          </label>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchGeneration')}
            </span>
            <select
              value={criteria.generation}
              onChange={(e) => update('generation', e.target.value)}
              className='input'>
              <option value=''>{t('advancedSearchAll')}</option>
              {generations.map((generation) => (
                <option key={generation} value={String(generation)}>
                  {t('advancedSearchGenerationOption', { generation })}
                </option>
              ))}
            </select>
          </label>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchLifeStatus')}
            </span>
            <select
              value={criteria.lifeStatus}
              onChange={(e) =>
                update('lifeStatus', e.target.value as LifeStatusFilter)
              }
              className='input'>
              <option value=''>{t('advancedSearchAll')}</option>
              <option value='alive'>{t('alive')}</option>
              <option value='deceased'>{t('deceased')}</option>
            </select>
          </label>

          <div className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchBirthRange')}
            </span>
            <div className='flex items-center gap-2'>
              <input
                type='number'
                inputMode='numeric'
                value={criteria.birthFrom}
                onChange={(e) => update('birthFrom', e.target.value)}
                placeholder={t('advancedSearchFromYear')}
                className='input'
                aria-label={t('advancedSearchBirthFrom')}
              />
              <span className='text-stone-400'>–</span>
              <input
                type='number'
                inputMode='numeric'
                value={criteria.birthTo}
                onChange={(e) => update('birthTo', e.target.value)}
                placeholder={t('advancedSearchToYear')}
                className='input'
                aria-label={t('advancedSearchBirthTo')}
              />
            </div>
          </div>

          <div className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchDeathRange')}
            </span>
            <div className='flex items-center gap-2'>
              <input
                type='number'
                inputMode='numeric'
                value={criteria.deathFrom}
                onChange={(e) => update('deathFrom', e.target.value)}
                placeholder={t('advancedSearchFromYear')}
                className='input'
                aria-label={t('advancedSearchDeathFrom')}
              />
              <span className='text-stone-400'>–</span>
              <input
                type='number'
                inputMode='numeric'
                value={criteria.deathTo}
                onChange={(e) => update('deathTo', e.target.value)}
                placeholder={t('advancedSearchToYear')}
                className='input'
                aria-label={t('advancedSearchDeathTo')}
              />
            </div>
          </div>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchInLaw')}
            </span>
            <select
              value={criteria.inLaw}
              onChange={(e) => update('inLaw', e.target.value as YesNoFilter)}
              className='input'>
              <option value=''>{t('advancedSearchAll')}</option>
              <option value='yes'>{t('yes')}</option>
              <option value='no'>{t('no')}</option>
            </select>
          </label>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchHasAvatar')}
            </span>
            <select
              value={criteria.hasAvatar}
              onChange={(e) =>
                update('hasAvatar', e.target.value as YesNoFilter)
              }
              className='input'>
              <option value=''>{t('advancedSearchAll')}</option>
              <option value='yes'>{t('yes')}</option>
              <option value='no'>{t('no')}</option>
            </select>
          </label>

          <label className='block text-sm'>
            <span className='mb-1.5 block font-medium text-stone-600'>
              {t('advancedSearchSort')}
            </span>
            <select
              value={sort}
              onChange={(e) => changeSort(e.target.value as AdvancedSearchSort)}
              className='input'>
              <option value='name'>{t('advancedSearchSortName')}</option>
              <option value='birthYearAsc'>
                {t('advancedSearchSortBirthAsc')}
              </option>
              <option value='birthYearDesc'>
                {t('advancedSearchSortBirthDesc')}
              </option>
              <option value='generationAsc'>
                {t('advancedSearchSortGenerationAsc')}
              </option>
              <option value='generationDesc'>
                {t('advancedSearchSortGenerationDesc')}
              </option>
              <option value='updatedDesc'>
                {t('advancedSearchSortUpdated')}
              </option>
            </select>
          </label>
        </div>

        <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
          <p
            role='status'
            aria-live='polite'
            className='text-sm text-stone-500'>
            {t('advancedSearchCount', {
              count: results.length,
              total: persons.length
            })}
          </p>
          {hasFilters && (
            <button
              type='button'
              onClick={reset}
              className='btn flex items-center gap-1.5 py-2.5'>
              <RotateCcw className='size-4' />
              {t('advancedSearchReset')}
            </button>
          )}
        </div>
      </section>

      {results.length === 0 ? (
        <div className='card-feature flex flex-col items-center gap-2 p-10 text-center'>
          <Users className='size-8 text-stone-300' />
          <p className='font-medium text-stone-700'>
            {t('advancedSearchNoResults')}
          </p>
          <p className='text-sm text-stone-500'>
            {t('advancedSearchNoResultsHint')}
          </p>
        </div>
      ) : (
        <section className='space-y-3'>
          {results.slice(0, visible).map((person) => (
            <Link
              key={person.id}
              href={`/dashboard/members/${person.id}`}
              className='group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-amber-200 hover:bg-amber-50/40'>
              <ResultAvatar person={person} />
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <p className='font-semibold text-stone-800'>
                    {person.full_name}
                  </p>
                  {person.other_names && (
                    <span className='text-sm text-stone-500'>
                      ({person.other_names})
                    </span>
                  )}
                  {person.is_in_law && (
                    <span className='rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                      {t('inLaw')}
                    </span>
                  )}
                  {person.is_deceased && (
                    <span className='rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                      {t('deceased')}
                    </span>
                  )}
                </div>
                <p className='mt-1 text-sm text-stone-500'>
                  {metaLine(person)}
                </p>
                {person.note && (
                  <p className='mt-1 line-clamp-1 text-sm text-stone-500'>
                    {person.note}
                  </p>
                )}
              </div>
              <ChevronRight className='size-5 shrink-0 text-stone-300 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-700' />
            </Link>
          ))}

          {results.length > visible && (
            <div className='pt-2 text-center'>
              <button
                type='button'
                onClick={() => setVisible((count) => count + PAGE_SIZE)}
                className='btn'>
                {t('advancedSearchShowMore', {
                  count: results.length - visible
                })}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
