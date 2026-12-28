import { compareByGivenName } from './givenName'
import { normalizeSearchText } from './search'

export type LifeStatusFilter = '' | 'alive' | 'deceased'
export type YesNoFilter = '' | 'yes' | 'no'
export type GenderFilter = '' | 'male' | 'female' | 'other'

export interface AdvancedSearchCriteria {
  keyword?: string
  gender?: GenderFilter
  birthFrom?: string | number | null
  birthTo?: string | number | null
  deathFrom?: string | number | null
  deathTo?: string | number | null
  generation?: string | number | null
  lifeStatus?: LifeStatusFilter
  inLaw?: YesNoFilter
  hasAvatar?: YesNoFilter
}

export type AdvancedSearchSort =
  | 'name'
  | 'birthYearAsc'
  | 'birthYearDesc'
  | 'generationAsc'
  | 'generationDesc'
  | 'updatedDesc'

export interface AdvancedSearchPerson {
  id: string
  full_name: string
  other_names?: string | null
  note?: string | null
  burial_place?: string | null
  gender: string
  birth_year?: number | null
  death_year?: number | null
  generation?: number | null
  is_deceased?: boolean | null
  is_in_law?: boolean | null
  avatar_url?: string | null
  updated_at?: string | null
}

function toYear(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(String(value).trim())
  return Number.isFinite(n) && Number.isInteger(n) ? n : null
}

function inYearRange(
  year: number | null | undefined,
  from: number | null,
  to: number | null
): boolean {
  if (from === null && to === null) return true
  if (typeof year !== 'number') return false
  if (from !== null && year < from) return false
  if (to !== null && year > to) return false
  return true
}

export function matchesAdvancedSearch(
  person: AdvancedSearchPerson,
  criteria: AdvancedSearchCriteria
): boolean {
  const keyword = normalizeSearchText(criteria.keyword)
  if (keyword) {
    const haystack = normalizeSearchText(
      [person.full_name, person.other_names, person.note, person.burial_place]
        .filter(Boolean)
        .join(' ')
    )
    if (!keyword.split(' ').every((word) => haystack.includes(word))) {
      return false
    }
  }

  if (criteria.gender && person.gender !== criteria.gender) return false

  if (
    !inYearRange(
      person.birth_year,
      toYear(criteria.birthFrom),
      toYear(criteria.birthTo)
    )
  ) {
    return false
  }

  if (
    !inYearRange(
      person.death_year,
      toYear(criteria.deathFrom),
      toYear(criteria.deathTo)
    )
  ) {
    return false
  }

  const generation = toYear(criteria.generation)
  if (generation !== null && person.generation !== generation) return false

  if (criteria.lifeStatus === 'alive' && person.is_deceased) return false
  if (criteria.lifeStatus === 'deceased' && !person.is_deceased) return false

  if (criteria.inLaw === 'yes' && !person.is_in_law) return false
  if (criteria.inLaw === 'no' && person.is_in_law) return false

  if (criteria.hasAvatar === 'yes' && !person.avatar_url) return false
  if (criteria.hasAvatar === 'no' && person.avatar_url) return false

  return true
}

export function filterAndSortPersons<T extends AdvancedSearchPerson>(
  persons: T[],
  criteria: AdvancedSearchCriteria,
  sort: AdvancedSearchSort = 'name'
): T[] {
  const filtered = persons.filter((person) =>
    matchesAdvancedSearch(person, criteria)
  )
  const byName = (a: T, b: T) =>
    compareByGivenName(a.full_name, b.full_name) || a.id.localeCompare(b.id)

  const byNullableNumber = (
    aVal: number | null | undefined,
    bVal: number | null | undefined,
    direction: 'asc' | 'desc',
    a: T,
    b: T
  ) => {
    const aMissing = aVal === null || aVal === undefined
    const bMissing = bVal === null || bVal === undefined
    if (aMissing && bMissing) return byName(a, b)
    if (aMissing) return 1
    if (bMissing) return -1
    return (direction === 'asc' ? aVal! - bVal! : bVal! - aVal!) || byName(a, b)
  }

  return filtered.sort((a, b) => {
    switch (sort) {
      case 'birthYearAsc':
        return byNullableNumber(a.birth_year, b.birth_year, 'asc', a, b)
      case 'birthYearDesc':
        return byNullableNumber(a.birth_year, b.birth_year, 'desc', a, b)
      case 'generationAsc':
        return byNullableNumber(a.generation, b.generation, 'asc', a, b)
      case 'generationDesc':
        return byNullableNumber(a.generation, b.generation, 'desc', a, b)
      case 'updatedDesc': {
        const aTime = a.updated_at ? Date.parse(a.updated_at) : 0
        const bTime = b.updated_at ? Date.parse(b.updated_at) : 0
        const aValid = Number.isFinite(aTime) ? aTime : 0
        const bValid = Number.isFinite(bTime) ? bTime : 0
        return bValid - aValid || byName(a, b)
      }
      case 'name':
      default:
        return byName(a, b)
    }
  })
}
