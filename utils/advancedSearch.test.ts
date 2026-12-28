import { describe, expect, it } from 'bun:test'

import {
  filterAndSortPersons,
  matchesAdvancedSearch,
  type AdvancedSearchPerson
} from '@/utils/advancedSearch'

const people: AdvancedSearchPerson[] = [
  {
    id: '1',
    full_name: 'Nguyễn Văn An',
    other_names: 'Anh Hai',
    note: 'Thương binh',
    gender: 'male',
    birth_year: 1940,
    death_year: 2010,
    generation: 2,
    is_deceased: true,
    is_in_law: false,
    avatar_url: 'avatars/1.jpg',
    updated_at: '2026-01-02T00:00:00Z'
  },
  {
    id: '2',
    full_name: 'Trần Thị Bình',
    other_names: null,
    note: null,
    gender: 'female',
    birth_year: 1950,
    death_year: null,
    generation: 2,
    is_deceased: false,
    is_in_law: true,
    avatar_url: null,
    updated_at: '2026-03-02T00:00:00Z'
  },
  {
    id: '3',
    full_name: 'Lê Minh Châu',
    other_names: 'Châu Út',
    note: null,
    gender: 'female',
    birth_year: 1995,
    death_year: null,
    generation: 3,
    is_deceased: false,
    is_in_law: false,
    avatar_url: null,
    updated_at: '2025-12-02T00:00:00Z'
  },
  {
    id: '4',
    full_name: 'Phạm Văn Đức',
    other_names: null,
    note: null,
    gender: 'male',
    birth_year: null,
    death_year: null,
    generation: null,
    is_deceased: false,
    is_in_law: false,
    avatar_url: null,
    updated_at: null
  }
]

const names = (list: AdvancedSearchPerson[]) => list.map((p) => p.full_name)

describe('matchesAdvancedSearch', () => {
  it('matches keywords without accents across names and notes', () => {
    expect(
      names(filterAndSortPersons(people, { keyword: 'nguyen van an' }, 'name'))
    ).toEqual(['Nguyễn Văn An'])
    expect(
      names(filterAndSortPersons(people, { keyword: 'CHAU ut' }, 'name'))
    ).toEqual(['Lê Minh Châu'])
    expect(
      names(filterAndSortPersons(people, { keyword: 'thuong binh' }, 'name'))
    ).toEqual(['Nguyễn Văn An'])
  })

  it('filters by gender, life status, in-law and avatar', () => {
    expect(names(filterAndSortPersons(people, { gender: 'female' }))).toEqual([
      'Lê Minh Châu',
      'Trần Thị Bình'
    ])
    expect(
      names(filterAndSortPersons(people, { lifeStatus: 'alive' }))
    ).toEqual(['Lê Minh Châu', 'Phạm Văn Đức', 'Trần Thị Bình'])
    expect(
      names(filterAndSortPersons(people, { lifeStatus: 'deceased' }))
    ).toEqual(['Nguyễn Văn An'])
    expect(names(filterAndSortPersons(people, { inLaw: 'yes' }))).toEqual([
      'Trần Thị Bình'
    ])
    expect(names(filterAndSortPersons(people, { hasAvatar: 'yes' }))).toEqual([
      'Nguyễn Văn An'
    ])
    expect(names(filterAndSortPersons(people, { hasAvatar: 'no' }))).toEqual([
      'Lê Minh Châu',
      'Phạm Văn Đức',
      'Trần Thị Bình'
    ])
  })

  it('filters inclusive birth/death year ranges and generation', () => {
    expect(
      names(
        filterAndSortPersons(people, { birthFrom: 1940, birthTo: 1950 }, 'name')
      )
    ).toEqual(['Nguyễn Văn An', 'Trần Thị Bình'])
    expect(
      names(filterAndSortPersons(people, { birthFrom: 1941 }, 'name'))
    ).toEqual(['Lê Minh Châu', 'Trần Thị Bình'])
    expect(
      names(filterAndSortPersons(people, { deathTo: 2010 }, 'name'))
    ).toEqual(['Nguyễn Văn An'])
    expect(
      names(filterAndSortPersons(people, { generation: '3' }, 'name'))
    ).toEqual(['Lê Minh Châu'])
  })

  it('combines criteria with AND logic', () => {
    expect(
      names(
        filterAndSortPersons(
          people,
          { gender: 'female', generation: 2, birthFrom: '1945' },
          'name'
        )
      )
    ).toEqual(['Trần Thị Bình'])
    expect(matchesAdvancedSearch(people[0], { keyword: 'khong co' })).toBe(
      false
    )
  })
})

describe('filterAndSortPersons sorting', () => {
  it('sorts by name using Vietnamese given-name order', () => {
    expect(names(filterAndSortPersons(people, {}, 'name'))).toEqual([
      'Nguyễn Văn An',
      'Trần Thị Bình',
      'Lê Minh Châu',
      'Phạm Văn Đức'
    ])
  })

  it('sorts birth years in both directions with missing values last', () => {
    expect(names(filterAndSortPersons(people, {}, 'birthYearAsc'))).toEqual([
      'Nguyễn Văn An',
      'Trần Thị Bình',
      'Lê Minh Châu',
      'Phạm Văn Đức'
    ])
    expect(names(filterAndSortPersons(people, {}, 'birthYearDesc'))).toEqual([
      'Lê Minh Châu',
      'Trần Thị Bình',
      'Nguyễn Văn An',
      'Phạm Văn Đức'
    ])
  })

  it('sorts generations and update time with missing values last', () => {
    expect(names(filterAndSortPersons(people, {}, 'generationAsc'))).toEqual([
      'Nguyễn Văn An',
      'Trần Thị Bình',
      'Lê Minh Châu',
      'Phạm Văn Đức'
    ])
    expect(names(filterAndSortPersons(people, {}, 'generationDesc'))).toEqual([
      'Lê Minh Châu',
      'Nguyễn Văn An',
      'Trần Thị Bình',
      'Phạm Văn Đức'
    ])
    expect(names(filterAndSortPersons(people, {}, 'updatedDesc'))).toEqual([
      'Trần Thị Bình',
      'Nguyễn Văn An',
      'Lê Minh Châu',
      'Phạm Văn Đức'
    ])
  })
})
