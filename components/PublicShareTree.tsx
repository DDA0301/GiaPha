'use client'

import { useEffect, useRef } from 'react'

import { formatLifeYears } from '@/utils/memberSearch'
import type { PublicSharePerson, PublicTreeNode } from '@/utils/publicShareTree'

function ShareNodeCard({
  person,
  onSelect
}: {
  person: PublicSharePerson
  onSelect: (id: string) => void
}) {
  const years = formatLifeYears(person)

  return (
    <button
      type='button'
      onClick={() => onSelect(person.id)}
      title={person.full_name}
      className={`group flex w-32 flex-col items-center gap-0.5 rounded-xl border border-border bg-surface px-2 py-1.5 text-center transition-colors hover:border-tertiary hover:bg-amber-50/40 ${
        person.is_deceased ? 'opacity-80' : ''
      }`}>
      <span className='line-clamp-2 max-w-full text-sm leading-snug font-medium break-words text-stone-800 transition-colors group-hover:text-amber-700'>
        {person.full_name}
      </span>
      {years && <span className='text-sm text-stone-500'>{years}</span>}
    </button>
  )
}

function TreeBranch({
  node,
  onSelect,
  isRoot = false
}: {
  node: PublicTreeNode<PublicSharePerson>
  onSelect: (id: string) => void
  isRoot?: boolean
}) {
  return (
    <li>
      <div
        data-tree-root={isRoot ? '' : undefined}
        className='relative z-10 inline-flex flex-col items-center'>
        <div className='flex items-stretch justify-center'>
          <ShareNodeCard person={node.person} onSelect={onSelect} />
          {node.spouses.map((spouse) => (
            <div key={spouse.id} className='flex items-stretch'>
              <span
                aria-hidden='true'
                className='flex w-3.5 shrink-0 items-center justify-center'>
                <span className='h-0.5 w-full rounded-full bg-amber-300' />
              </span>
              <ShareNodeCard person={spouse} onSelect={onSelect} />
            </div>
          ))}
        </div>
      </div>

      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <TreeBranch
              key={child.person.id}
              node={child}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function PublicShareTree({
  forest,
  onSelect,
  ariaLabel
}: {
  forest: PublicTreeNode<PublicSharePerson>[]
  onSelect: (id: string) => void
  ariaLabel: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Wide trees scroll horizontally; open on the root so a phone does not
  // start at the far-left edge of a lower branch.
  useEffect(() => {
    const container = scrollRef.current
    if (!container || container.scrollWidth <= container.clientWidth) return
    const rootRow =
      container.querySelector<HTMLElement>('[data-tree-root]') ?? null
    if (!rootRow) return
    const containerRect = container.getBoundingClientRect()
    const rootRect = rootRow.getBoundingClientRect()
    container.scrollLeft =
      container.scrollLeft +
      rootRect.left +
      rootRect.width / 2 -
      (containerRect.left + containerRect.width / 2)
  }, [forest])

  return (
    <div
      ref={scrollRef}
      role='region'
      aria-label={ariaLabel}
      tabIndex={0}
      className='overflow-x-auto overscroll-x-contain rounded-3xl border border-border bg-stone-50/60'>
      <div className='mx-auto w-max px-4 py-5 sm:px-6'>
        <div className='mx-auto w-max space-y-8'>
          {forest.map((node, index) => (
            <div key={node.person.id} className='public-tree'>
              <ul>
                <TreeBranch
                  node={node}
                  onSelect={onSelect}
                  isRoot={index === 0}
                />
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
