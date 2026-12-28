import { compareBirth } from '@/utils/compareBirth'

export interface PublicTreePerson {
  id: string
  full_name: string
  gender?: string
  birth_year?: number | null
  birth_month?: number | null
  birth_day?: number | null
  death_year?: number | null
  is_deceased?: boolean | null
  is_in_law?: boolean | null
  birth_order?: number | null
  generation?: number | null
}

export interface PublicTreeRelationship {
  type: string
  person_a: string
  person_b: string
}

export interface PublicSharePerson extends PublicTreePerson {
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

export interface PublicShareRelationship extends PublicTreeRelationship {
  id: string
}

export interface PublicTreeRelations<P extends PublicTreePerson> {
  byId: Map<string, P>
  spousesOf: Map<string, string[]>
  childrenOf: Map<string, string[]>
  parentsOf: Map<string, string[]>
}

export interface PublicTreeNode<P extends PublicTreePerson> {
  person: P
  spouses: P[]
  children: PublicTreeNode<P>[]
}

function addUnique(map: Map<string, string[]>, key: string, value: string) {
  const list = map.get(key)
  if (!list) map.set(key, [value])
  else if (!list.includes(value)) list.push(value)
}

export function buildPublicTreeRelations<P extends PublicTreePerson>(
  persons: readonly P[],
  relationships: readonly PublicTreeRelationship[]
): PublicTreeRelations<P> {
  const byId = new Map(persons.map((person) => [person.id, person]))
  const spousesOf = new Map<string, string[]>()
  const childrenOf = new Map<string, string[]>()
  const parentsOf = new Map<string, string[]>()

  for (const rel of relationships) {
    if (rel.person_a === rel.person_b) continue
    if (!byId.has(rel.person_a) || !byId.has(rel.person_b)) continue
    if (rel.type === 'marriage') {
      addUnique(spousesOf, rel.person_a, rel.person_b)
      addUnique(spousesOf, rel.person_b, rel.person_a)
    } else if (
      rel.type === 'biological_child' ||
      rel.type === 'adopted_child'
    ) {
      addUnique(childrenOf, rel.person_a, rel.person_b)
      addUnique(parentsOf, rel.person_b, rel.person_a)
    }
  }

  return { byId, spousesOf, childrenOf, parentsOf }
}

export function getPublicTreeSpouses<P extends PublicTreePerson>(
  personId: string,
  relations: PublicTreeRelations<P>
): P[] {
  return (relations.spousesOf.get(personId) ?? [])
    .map((id) => relations.byId.get(id))
    .filter((person): person is P => Boolean(person))
    .sort((a, b) => compareBirth(a, b, { useOrder: false }))
}

export function getPublicTreeChildren<P extends PublicTreePerson>(
  personId: string,
  relations: PublicTreeRelations<P>
): P[] {
  const ids = new Set<string>()
  const collect = (parentId: string) => {
    for (const childId of relations.childrenOf.get(parentId) ?? []) {
      if (childId !== personId && relations.byId.has(childId)) {
        ids.add(childId)
      }
    }
  }
  collect(personId)
  for (const spouseId of relations.spousesOf.get(personId) ?? []) {
    collect(spouseId)
  }
  return Array.from(ids)
    .map((id) => relations.byId.get(id)!)
    .sort((a, b) => compareBirth(a, b))
}

function compareRootCandidates<P extends PublicTreePerson>(a: P, b: P) {
  const inLawA = a.is_in_law ? 1 : 0
  const inLawB = b.is_in_law ? 1 : 0
  if (inLawA !== inLawB) return inLawA - inLawB
  const genA = a.generation ?? Number.POSITIVE_INFINITY
  const genB = b.generation ?? Number.POSITIVE_INFINITY
  if (genA !== genB) return genA - genB
  return compareBirth(a, b, { useOrder: false })
}

/**
 * One root per connected family component: a bloodline ancestor without
 * parents (not a married-in spouse) when possible, then the lowest generation.
 */
export function getPublicTreeRoots<P extends PublicTreePerson>(
  persons: readonly P[],
  relations: PublicTreeRelations<P>
): P[] {
  if (persons.length === 0) return []

  const neighbors = new Map<string, Set<string>>()
  const link = (a: string, b: string) => {
    const setA = neighbors.get(a) ?? new Set<string>()
    setA.add(b)
    neighbors.set(a, setA)
    const setB = neighbors.get(b) ?? new Set<string>()
    setB.add(a)
    neighbors.set(b, setB)
  }
  for (const [personId, spouses] of relations.spousesOf) {
    for (const spouseId of spouses) link(personId, spouseId)
  }
  for (const [parentId, children] of relations.childrenOf) {
    for (const childId of children) link(parentId, childId)
  }

  const seen = new Set<string>()
  const roots: P[] = []
  const ordered = [...persons].sort(compareRootCandidates)

  for (const person of ordered) {
    if (seen.has(person.id)) continue

    const component: string[] = []
    const queue = [person.id]
    seen.add(person.id)
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]
      component.push(id)
      for (const neighbor of neighbors.get(id) ?? []) {
        if (!seen.has(neighbor)) {
          seen.add(neighbor)
          queue.push(neighbor)
        }
      }
    }

    const members = component
      .map((id) => relations.byId.get(id))
      .filter((member): member is P => Boolean(member))
    const noParents = members.filter(
      (member) => (relations.parentsOf.get(member.id)?.length ?? 0) === 0
    )
    const pool = noParents.length > 0 ? noParents : members
    pool.sort(compareRootCandidates)
    if (pool[0]) roots.push(pool[0])
  }

  return roots
}

/**
 * Builds a display forest: every person appears once, spouses sit beside
 * their partner, and children hang under the couple. Cyclic or disconnected
 * data cannot loop or drop someone from the page.
 */
export function buildPublicTreeForest<P extends PublicTreePerson>(
  persons: readonly P[],
  relations: PublicTreeRelations<P>
): PublicTreeNode<P>[] {
  const roots = getPublicTreeRoots(persons, relations)
  const placed = new Set<string>()

  const buildNode = (
    personId: string,
    path: ReadonlySet<string>
  ): PublicTreeNode<P> | null => {
    if (placed.has(personId) || path.has(personId)) return null
    const person = relations.byId.get(personId)
    if (!person) return null
    placed.add(personId)

    const spouses: P[] = []
    for (const spouseId of relations.spousesOf.get(personId) ?? []) {
      if (spouseId === personId || placed.has(spouseId) || path.has(spouseId)) {
        continue
      }
      const spouse = relations.byId.get(spouseId)
      if (!spouse || spouses.some((item) => item.id === spouse.id)) continue
      spouses.push(spouse)
      placed.add(spouse.id)
    }
    spouses.sort((a, b) => compareBirth(a, b, { useOrder: false }))

    const nextPath = new Set(path)
    nextPath.add(personId)
    spouses.forEach((spouse) => nextPath.add(spouse.id))

    const childIds = new Set<string>()
    const collectChildren = (parentId: string) => {
      for (const childId of relations.childrenOf.get(parentId) ?? []) {
        if (
          relations.byId.has(childId) &&
          !placed.has(childId) &&
          !nextPath.has(childId)
        ) {
          childIds.add(childId)
        }
      }
    }
    collectChildren(personId)
    spouses.forEach((spouse) => collectChildren(spouse.id))

    const children = Array.from(childIds)
      .map((id) => relations.byId.get(id)!)
      .sort((a, b) => compareBirth(a, b))
      .map((child) => buildNode(child.id, nextPath))
      .filter((child): child is PublicTreeNode<P> => child !== null)

    return { person, spouses, children }
  }

  const forest: PublicTreeNode<P>[] = []
  for (const root of roots) {
    const node = buildNode(root.id, new Set())
    if (node) forest.push(node)
  }

  // Safety net for people not reached from a component root (odd/cyclic data).
  const ordered = [...persons].sort(compareRootCandidates)
  for (const person of ordered) {
    if (placed.has(person.id)) continue
    const node = buildNode(person.id, new Set())
    if (node) forest.push(node)
  }

  return forest
}
