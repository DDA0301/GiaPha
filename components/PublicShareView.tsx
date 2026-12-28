'use client'

import { Eye, Search, Users } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import config from '@/app/config'
import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n/useI18n'
import { compareByGivenName } from '@/utils/givenName'
import { normalizeSearchText } from '@/utils/search'

export interface PublicSharePerson {
  id: string
  full_name: string
  gender: string
  birth_year: number | null
  birth_month: number | null
  birth_day: number | null
  death_year: number | null
  death_month: number | null
  death_day: number | null
  is_deceased: boolean | null
  is_in_law: boolean | null
  birth_order: number | null
  generation: number | null
  other_names: string | null
  note: string | null
  burial_place: string | null
}

export interface PublicShareRelationship {
  id: string
  type: string
  person_a: string
  person_b: string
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

  const byId = useMemo(
    () => new Map(persons.map((person) => [person.id, person])),
    [persons]
  )

  const relations = useMemo(() => {
    const spouses = new Map<string, Set<string>>()
    const parents = new Map<string, Set<string>>()
    const children = new Map<string, Set<string>>()
    const add = (map: Map<string, Set<string>>, key: string, value: string) => {
      const set = map.get(key) ?? new Set<string>()
      set.add(value)
      map.set(key, set)
    }
    for (const rel of relationships) {
      if (!byId.has(rel.person_a) || !byId.has(rel.person_b)) continue
      if (rel.type === 'marriage') {
        add(spouses, rel.person_a, rel.person_b)
        add(spouses, rel.person_b, rel.person_a)
      } else if (
        rel.type === 'biological_child' ||
        rel.type === 'adopted_child'
      ) {
        add(children, rel.person_a, rel.person_b)
        add(parents, rel.person_b, rel.person_a)
      }
    }
    return { spouses, parents, children }
  }, [relationships, byId])

  const namesFor = (ids: Set<string> | undefined) =>
    ids
      ? Array.from(ids)
          .map((id) => byId.get(id)?.full_name)
          .filter((name): name is string => Boolean(name))
          .sort(compareByGivenName)
          .join(', ')
      : ''

  const keyword = normalizeSearchText(query)
  const filtered = useMemo(() => {
    if (!keyword) return persons
    return persons.filter((person) => {
      const text = normalizeSearchText(
        [person.full_name, person.other_names].filter(Boolean).join(' ')
      )
      return keyword.split(' ').every((word) => text.includes(word))
    })
  }, [persons, keyword])

  const groups = useMemo(() => {
    const map = new Map<number | null, PublicSharePerson[]>()
    for (const person of filtered) {
      const key = person.generation ?? null
      const list = map.get(key) ?? []
      list.push(person)
      map.set(key, list)
    }
    const keys = Array.from(map.keys()).sort((a, b) => {
      if (a === null) return 1
      if (b === null) return -1
      return a - b
    })
    return keys.map((key) => ({
      generation: key,
      people: (map.get(key) ?? []).sort(
        (a, b) =>
          compareByGivenName(a.full_name, b.full_name) ||
          a.id.localeCompare(b.id)
      )
    }))
  }, [filtered])

  const rootName = rootPersonId
    ? (byId.get(rootPersonId)?.full_name ?? null)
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
            <span className='hidden items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-600 sm:inline-flex'>
              <Eye className='size-3.5' />
              {t('publicShareReadOnly')}
            </span>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className='mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8'>
        <div className='mb-8'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='font-serif text-3xl font-semibold text-stone-800'>
              {treeName}
            </h1>
            {shareLabel && (
              <span className='rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800'>
                {shareLabel}
              </span>
            )}
          </div>
          {treeDescription && (
            <p className='mt-2 max-w-2xl text-stone-600'>{treeDescription}</p>
          )}
          <div className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500'>
            <span className='inline-flex items-center gap-1.5'>
              <Users className='size-4' />
              {t('publicShareMembersCount', { count: persons.length })}
            </span>
            {rootName && (
              <span>{t('publicShareBranchNote', { name: rootName })}</span>
            )}
          </div>
          <p className='mt-2 text-xs text-stone-500'>
            {t('publicSharePrivacy')}
          </p>
        </div>

        <div className='relative mb-6 max-w-md'>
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

        {filtered.length === 0 ? (
          <div className='card-feature p-10 text-center text-sm text-stone-500'>
            {t('publicShareNoResults')}
          </div>
        ) : (
          <div className='space-y-8'>
            {groups.map(({ generation, people }) => (
              <section key={generation ?? 'other'}>
                <h2 className='mb-3 font-serif text-xl font-semibold text-stone-800'>
                  {generation === null
                    ? t('publicShareOtherGeneration')
                    : t('advancedSearchGenerationOption', { generation })}
                </h2>
                <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                  {people.map((person) => {
                    const spouseNames = namesFor(
                      relations.spouses.get(person.id)
                    )
                    const parentNames = namesFor(
                      relations.parents.get(person.id)
                    )
                    const childNames = namesFor(
                      relations.children.get(person.id)
                    )
                    const years = [
                      person.birth_year ? `* ${person.birth_year}` : null,
                      person.death_year ? `† ${person.death_year}` : null
                    ]
                      .filter(Boolean)
                      .join('  ')
                    return (
                      <article
                        key={person.id}
                        className='rounded-2xl border border-border bg-surface p-4'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <h3 className='font-semibold text-stone-800'>
                            {person.full_name}
                          </h3>
                          {person.is_in_law && (
                            <span className='rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600'>
                              {t('inLaw')}
                            </span>
                          )}
                        </div>
                        {person.other_names && (
                          <p className='mt-0.5 text-sm text-stone-500'>
                            {person.other_names}
                          </p>
                        )}
                        <p className='mt-1 text-sm text-stone-600'>
                          {[
                            person.gender === 'male'
                              ? t('male')
                              : person.gender === 'female'
                                ? t('female')
                                : null,
                            years
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <dl className='mt-3 space-y-1 text-sm'>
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
                        {person.note && (
                          <p className='mt-3 border-t border-stone-100 pt-3 text-sm whitespace-pre-line text-stone-600'>
                            {person.note}
                          </p>
                        )}
                        {person.burial_place && (
                          <p className='mt-2 text-sm text-stone-500'>
                            {t('burialPlace')}: {person.burial_place}
                          </p>
                        )}
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <Footer className='mt-auto border-t border-stone-200 bg-white' />
    </div>
  )
}
