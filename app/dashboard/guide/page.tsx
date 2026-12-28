import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Database,
  FolderTree,
  GitMerge,
  Image as ImageIcon,
  Info,
  Lightbulb,
  ListOrdered,
  Lock,
  Network,
  PenLine,
  Rocket,
  Search,
  Share2,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import {
  guideContent,
  type GuideBlock,
  type GuideIconName,
  type GuideSection
} from '@/lib/i18n/guideContent'
import { getServerTranslations } from '@/lib/i18n/server'

const GUIDE_ICONS: Record<GuideIconName, LucideIcon> = {
  rocket: Rocket,
  lock: Lock,
  shield: ShieldCheck,
  users: Users,
  folder: FolderTree,
  'user-plus': UserPlus,
  'git-merge': GitMerge,
  network: Network,
  search: Search,
  'list-ordered': ListOrdered,
  'book-open': BookOpen,
  calendar: CalendarDays,
  image: ImageIcon,
  pen: PenLine,
  share: Share2,
  'user-cog': UserCog,
  database: Database,
  lightbulb: Lightbulb
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('guidePageTitle') }
}

export default async function GuidePage() {
  const { t, locale } = await getServerTranslations()
  const sections = guideContent[locale]

  return (
    <main className='mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8'>
      <header className='max-w-3xl'>
        <h1 className='title'>{t('guidePageTitle')}</h1>
        <p className='mt-2 text-sm leading-relaxed text-stone-600'>
          {t('guidePageDescription')}
        </p>
      </header>

      <div className='mt-6 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start'>
        <aside className='space-y-3'>
          <details className='group rounded-3xl border border-border bg-surface p-4 lg:hidden'>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-stone-700 [&::-webkit-details-marker]:hidden'>
              {t('guideToc')}
              <ChevronDown
                aria-hidden='true'
                className='size-4 text-stone-400 transition-transform group-open:rotate-180'
              />
            </summary>
            <nav className='mt-3'>
              <ul className='space-y-0.5'>
                {sections.map((section) => {
                  const Icon = GUIDE_ICONS[section.icon]
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className='flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-800'>
                        <Icon
                          aria-hidden='true'
                          className='size-4 shrink-0 text-stone-400'
                        />
                        {section.title}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </details>

          <nav
            aria-label={t('guideToc')}
            className='hidden rounded-3xl border border-border bg-surface p-4 lg:sticky lg:top-24 lg:block'>
            <p className='mb-2 px-2.5 text-sm font-medium text-stone-500'>
              {t('guideToc')}
            </p>
            <ul className='max-h-[calc(100vh-9rem)] space-y-0.5 overflow-y-auto pr-1'>
              {sections.map((section) => {
                const Icon = GUIDE_ICONS[section.icon]
                return (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className='flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-800'>
                      <Icon
                        aria-hidden='true'
                        className='size-4 shrink-0 text-stone-400'
                      />
                      {section.title}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <div className='space-y-5'>
          {sections.map((section) => (
            <GuideSectionCard
              key={section.id}
              section={section}
              tipLabel={t('guideTip')}
              noteLabel={t('guideNote')}
              openLabel={t('guideOpenFeature')}
            />
          ))}
        </div>
      </div>
    </main>
  )
}

function GuideSectionCard({
  section,
  tipLabel,
  noteLabel,
  openLabel
}: {
  section: GuideSection
  tipLabel: string
  noteLabel: string
  openLabel: string
}) {
  const Icon = GUIDE_ICONS[section.icon]

  return (
    <section
      id={section.id}
      className='scroll-mt-24 rounded-3xl border border-border bg-surface p-5 sm:p-6'>
      <div className='flex items-start gap-3'>
        <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
          <Icon className='size-5' aria-hidden='true' />
        </span>
        <div className='min-w-0'>
          <h2 className='font-serif text-xl font-semibold text-stone-800'>
            {section.title}
          </h2>
          <p className='mt-1 text-sm leading-relaxed text-stone-600'>
            {section.intro}
          </p>
        </div>
      </div>

      <div className='mt-4 space-y-4'>
        {section.blocks.map((block, index) => (
          <GuideBlockView
            key={index}
            block={block}
            tipLabel={tipLabel}
            noteLabel={noteLabel}
          />
        ))}
      </div>

      {section.link && (
        <div className='mt-5'>
          <Link
            href={section.link.href}
            className='inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-tertiary hover:bg-stone-50 hover:text-tertiary'>
            <span className='text-stone-500'>{openLabel}:</span>
            {section.link.label}
          </Link>
        </div>
      )}
    </section>
  )
}

function GuideBlockView({
  block,
  tipLabel,
  noteLabel
}: {
  block: GuideBlock
  tipLabel: string
  noteLabel: string
}) {
  if (block.kind === 'tip') {
    return (
      <div className='flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-sm leading-relaxed text-amber-900'>
        <Lightbulb
          className='mt-0.5 size-4 shrink-0 text-amber-700'
          aria-hidden='true'
        />
        <p>
          <span className='font-medium'>{tipLabel}: </span>
          {block.text}
        </p>
      </div>
    )
  }

  if (block.kind === 'note') {
    return (
      <div className='flex gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 text-sm leading-relaxed text-rose-800'>
        <Info
          className='mt-0.5 size-4 shrink-0 text-rose-600'
          aria-hidden='true'
        />
        <p>
          <span className='font-medium'>{noteLabel}: </span>
          {block.text}
        </p>
      </div>
    )
  }

  return (
    <div>
      {block.heading && (
        <h3 className='mb-2 text-base font-semibold text-stone-800'>
          {block.heading}
        </h3>
      )}
      {block.kind === 'text' && (
        <div className='space-y-2 text-sm leading-relaxed text-stone-600'>
          {block.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      )}
      {block.kind === 'steps' && (
        <ol className='space-y-2'>
          {block.items.map((item, index) => (
            <li
              key={index}
              className='flex items-start gap-2.5 text-sm leading-relaxed text-stone-600'>
              <span className='mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-medium text-amber-800'>
                {index + 1}
              </span>
              <span className='min-w-0 pt-0.5'>{item}</span>
            </li>
          ))}
        </ol>
      )}
      {block.kind === 'bullets' && (
        <ul className='space-y-2'>
          {block.items.map((item, index) => (
            <li
              key={index}
              className='flex items-start gap-2.5 text-sm leading-relaxed text-stone-600'>
              <span
                aria-hidden='true'
                className='mt-2 size-1.5 shrink-0 rounded-full bg-tertiary/70'
              />
              <span className='min-w-0'>{item}</span>
            </li>
          ))}
        </ul>
      )}
      {block.kind === 'table' && (
        <div className='overflow-x-auto rounded-2xl border border-border'>
          <table className='w-full border-collapse text-left text-sm'>
            <thead className='bg-stone-50 text-stone-600'>
              <tr>
                <th className='min-w-40 px-3.5 py-2.5 font-medium'>
                  {block.headers[0]}
                </th>
                <th className='px-3.5 py-2.5 font-medium'>
                  {block.headers[1]}
                </th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.label} className='border-t border-border'>
                  <td className='px-3.5 py-2.5 align-top font-medium text-stone-700'>
                    {row.label}
                  </td>
                  <td className='px-3.5 py-2.5 align-top leading-relaxed text-stone-600'>
                    {row.text}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
