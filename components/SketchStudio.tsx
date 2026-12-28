'use client'

import {
  Download,
  Image as ImageIcon,
  ImagePlus,
  Lightbulb,
  Loader2,
  PenLine,
  ShieldCheck,
  Upload
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { applySketchAvatarAction } from '@/app/actions/avatar'
import PersonSelector from '@/components/PersonSelector'
import { useI18n } from '@/lib/i18n/useI18n'
import type { Person } from '@/types'
import {
  IMAGE_ACCEPT,
  MAX_SOURCE_IMAGE_BYTES,
  validateImageFile
} from '@/utils/imageUpload'
import {
  createSketchBlob,
  type SketchDetail,
  type SketchFraming
} from '@/utils/sketch'

const DETAIL_OPTIONS: {
  value: SketchDetail
  labelKey: 'sketchStyleSimple' | 'sketchStyleBalanced' | 'sketchStyleDetailed'
  hintKey:
    | 'sketchStyleSimpleHint'
    | 'sketchStyleBalancedHint'
    | 'sketchStyleDetailedHint'
}[] = [
  {
    value: 'simple',
    labelKey: 'sketchStyleSimple',
    hintKey: 'sketchStyleSimpleHint'
  },
  {
    value: 'balanced',
    labelKey: 'sketchStyleBalanced',
    hintKey: 'sketchStyleBalancedHint'
  },
  {
    value: 'detailed',
    labelKey: 'sketchStyleDetailed',
    hintKey: 'sketchStyleDetailedHint'
  }
]

const FRAMING_OPTIONS: {
  value: SketchFraming
  labelKey: 'sketchFramingPortrait' | 'sketchFramingCenter'
}[] = [
  { value: 'portrait', labelKey: 'sketchFramingPortrait' },
  { value: 'center', labelKey: 'sketchFramingCenter' }
]

export default function SketchStudio({
  persons,
  canEdit,
  treeName
}: {
  persons: Person[]
  canEdit: boolean
  treeName: string | null
}) {
  const { t } = useI18n()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef(0)
  const activeRef = useRef(true)
  const originalUrlRef = useRef<string | null>(null)
  const sketchUrlRef = useRef<string | null>(null)

  const [file, setFile] = useState<File | null>(null)
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [sketchBlob, setSketchBlob] = useState<Blob | null>(null)
  const [sketchUrl, setSketchUrl] = useState<string | null>(null)
  const [detail, setDetail] = useState<SketchDetail>('balanced')
  const [framing, setFraming] = useState<SketchFraming>('portrait')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)
  const [applyError, setApplyError] = useState<string | null>(null)
  const [applyNotice, setApplyNotice] = useState<string | null>(null)

  useEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
      if (originalUrlRef.current) {
        URL.revokeObjectURL(originalUrlRef.current)
      }
      if (sketchUrlRef.current) URL.revokeObjectURL(sketchUrlRef.current)
    }
  }, [])

  const runSketch = useCallback(
    async (
      source: File,
      nextDetail: SketchDetail,
      nextFraming: SketchFraming
    ) => {
      const requestId = ++requestRef.current
      setGenerating(true)
      setError(null)

      // Yield one frame so the loading state paints before the pixel work runs.
      await new Promise((resolve) => window.setTimeout(resolve, 30))
      if (!activeRef.current || requestRef.current !== requestId) return

      try {
        const blob = await createSketchBlob(source, {
          detail: nextDetail,
          framing: nextFraming
        })
        if (!activeRef.current || requestRef.current !== requestId) return
        const nextUrl = URL.createObjectURL(blob)
        if (sketchUrlRef.current) URL.revokeObjectURL(sketchUrlRef.current)
        sketchUrlRef.current = nextUrl
        setSketchBlob(blob)
        setSketchUrl(nextUrl)
      } catch (err) {
        if (!activeRef.current || requestRef.current !== requestId) return
        console.error('Sketch generation failed:', err)
        if (sketchUrlRef.current) {
          URL.revokeObjectURL(sketchUrlRef.current)
          sketchUrlRef.current = null
        }
        setSketchBlob(null)
        setSketchUrl(null)
        setError(
          err instanceof DOMException
            ? t('sketchErrorDecode')
            : t('sketchErrorProcess')
        )
      } finally {
        if (activeRef.current && requestRef.current === requestId) {
          setGenerating(false)
        }
      }
    },
    [t]
  )

  const handleFile = useCallback(
    async (next: File | null | undefined) => {
      if (!next) return
      const validation = await validateImageFile(next, MAX_SOURCE_IMAGE_BYTES)
      if (!validation.ok) {
        setError(
          validation.reason === 'too-large'
            ? t('sketchErrorTooLarge')
            : t('sketchErrorUnsupported')
        )
        return
      }
      if (originalUrlRef.current) {
        URL.revokeObjectURL(originalUrlRef.current)
      }
      const nextOriginalUrl = URL.createObjectURL(next)
      originalUrlRef.current = nextOriginalUrl
      if (sketchUrlRef.current) {
        URL.revokeObjectURL(sketchUrlRef.current)
        sketchUrlRef.current = null
      }
      setOriginalUrl(nextOriginalUrl)
      setSketchBlob(null)
      setSketchUrl(null)
      setApplyError(null)
      setApplyNotice(null)
      setFile(next)
      void runSketch(next, detail, framing)
    },
    [detail, framing, runSketch, t]
  )

  const changeDetail = (nextDetail: SketchDetail) => {
    setDetail(nextDetail)
    setApplyError(null)
    setApplyNotice(null)
    if (file) void runSketch(file, nextDetail, framing)
  }

  const changeFraming = (nextFraming: SketchFraming) => {
    setFraming(nextFraming)
    setApplyError(null)
    setApplyNotice(null)
    if (file) void runSketch(file, detail, nextFraming)
  }

  const openPicker = () => inputRef.current?.click()

  const handleSelectPerson = (personId: string | null) => {
    setSelectedPersonId(personId)
    setApplyError(null)
    setApplyNotice(null)
  }

  const handleApply = async () => {
    if (
      !sketchBlob ||
      !selectedPersonId ||
      applying ||
      generating ||
      !canEdit
    ) {
      return
    }
    const person = persons.find((item) => item.id === selectedPersonId)
    setApplying(true)
    setApplyError(null)
    setApplyNotice(null)
    try {
      const formData = new FormData()
      formData.append('personId', selectedPersonId)
      formData.append(
        'file',
        new File([sketchBlob], 'avatar-sketch.png', { type: 'image/png' })
      )
      const result = await applySketchAvatarAction(formData)
      if (result.error) {
        setApplyError(result.error)
        return
      }
      setApplyNotice(t('sketchApplySuccess', { name: person?.full_name ?? '' }))
      router.refresh()
    } catch (err) {
      console.error('Failed to apply sketch avatar:', err)
      setApplyError(t('sketchApplyError'))
    } finally {
      setApplying(false)
    }
  }

  const hasSketch = Boolean(sketchUrl) && !generating

  return (
    <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start'>
      <section className='rounded-3xl border border-border bg-surface p-5 sm:p-6'>
        <div className='flex items-center gap-3'>
          <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-medium text-amber-800'>
            1
          </span>
          <h2 className='text-base font-semibold text-stone-800'>
            {t('sketchStep1')}
          </h2>
        </div>

        <input
          ref={inputRef}
          type='file'
          accept={IMAGE_ACCEPT}
          className='sr-only'
          aria-label={t('sketchUploadTitle')}
          onChange={(event) => {
            const next = event.target.files?.[0]
            event.target.value = ''
            void handleFile(next)
          }}
        />

        <button
          type='button'
          onClick={openPicker}
          onDragOver={(event) => {
            event.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={(event) => {
            event.preventDefault()
            setDragOver(false)
          }}
          onDrop={(event) => {
            event.preventDefault()
            setDragOver(false)
            void handleFile(event.dataTransfer.files?.[0])
          }}
          className={`mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 text-center transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none ${
            file ? 'py-3' : 'py-10'
          } ${
            dragOver
              ? 'border-amber-400 bg-amber-50/60'
              : 'border-border bg-stone-50/40 hover:border-tertiary hover:bg-stone-50'
          }`}>
          {file ? (
            <span className='flex items-center gap-2 text-sm font-medium text-stone-700'>
              <ImagePlus aria-hidden='true' className='size-4 text-amber-700' />
              {t('sketchChooseAnother')}
            </span>
          ) : (
            <>
              <span className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
                <Upload aria-hidden='true' className='size-5' />
              </span>
              <span className='text-sm font-medium text-stone-700'>
                {t('sketchUploadTitle')}
              </span>
              <span className='max-w-sm text-sm text-stone-500'>
                {t('sketchUploadHint')}
              </span>
            </>
          )}
        </button>

        {error && (
          <p
            role='alert'
            className='mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800'>
            {error}
          </p>
        )}

        {!file ? (
          <div className='mt-4 flex min-h-64 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-stone-50/40 p-6 text-center'>
            <ImageIcon aria-hidden='true' className='size-8 text-stone-300' />
            <p className='text-sm font-medium text-stone-600'>
              {t('sketchEmptyTitle')}
            </p>
            <p className='text-sm text-stone-500'>{t('sketchEmptyHint')}</p>
          </div>
        ) : (
          <>
            <div className='mt-4 grid gap-4 sm:grid-cols-2'>
              <figure>
                <figcaption className='mb-2 flex items-center gap-2 text-sm font-medium text-stone-600'>
                  <ImageIcon
                    aria-hidden='true'
                    className='size-4 text-stone-400'
                  />
                  {t('sketchPreviewOriginal')}
                </figcaption>
                <div className='overflow-hidden rounded-2xl border border-border bg-stone-50'>
                  {originalUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={originalUrl}
                      alt={t('sketchPreviewOriginal')}
                      draggable={false}
                      className='aspect-square w-full object-contain'
                    />
                  )}
                </div>
              </figure>

              <figure>
                <figcaption className='mb-2 flex items-center gap-2 text-sm font-medium text-stone-600'>
                  <PenLine
                    aria-hidden='true'
                    className='size-4 text-amber-700'
                  />
                  {t('sketchPreviewResult')}
                </figcaption>
                <div className='relative overflow-hidden rounded-2xl border border-border bg-white'>
                  {sketchUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sketchUrl}
                      alt={t('sketchPreviewAlt')}
                      draggable={false}
                      className='aspect-square w-full object-contain'
                    />
                  ) : (
                    <div className='flex aspect-square w-full items-center justify-center'>
                      <Loader2
                        aria-hidden='true'
                        className='size-6 animate-spin text-amber-700'
                      />
                    </div>
                  )}
                  {generating && sketchUrl && (
                    <div className='absolute inset-0 flex items-center justify-center bg-white/70'>
                      <span className='flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-stone-700'>
                        <Loader2
                          aria-hidden='true'
                          className='size-4 animate-spin text-amber-700'
                        />
                        {t('sketchGenerating')}
                      </span>
                    </div>
                  )}
                </div>
              </figure>
            </div>

            {sketchUrl && (
              <div className='mt-4 rounded-2xl border border-border bg-stone-50/50 p-4'>
                <p className='text-sm font-medium text-stone-600'>
                  {t('sketchAvatarPreviewTitle')}
                </p>
                <div className='mt-3 flex items-end gap-4'>
                  <div className='flex flex-col items-center gap-1.5'>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sketchUrl}
                      alt={t('sketchPreviewAlt')}
                      className='size-16 rounded-full border border-border bg-white object-cover'
                    />
                    <span className='text-sm text-stone-500'>64px</span>
                  </div>
                  <div className='flex flex-col items-center gap-1.5'>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sketchUrl}
                      alt={t('sketchPreviewAlt')}
                      className='size-10 rounded-full border border-border bg-white object-cover'
                    />
                    <span className='text-sm text-stone-500'>40px</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <div className='space-y-5'>
        <section className='rounded-3xl border border-border bg-surface p-5'>
          <div className='flex items-center gap-3'>
            <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-medium text-amber-800'>
              2
            </span>
            <h2 className='text-base font-semibold text-stone-800'>
              {t('sketchStep2')}
            </h2>
          </div>

          <p className='mt-4 text-sm font-medium text-stone-600'>
            {t('sketchStyleTitle')}
          </p>
          <div
            role='group'
            aria-label={t('sketchStyleTitle')}
            className='mt-2 space-y-2'>
            {DETAIL_OPTIONS.map((option) => {
              const active = detail === option.value
              return (
                <button
                  key={option.value}
                  type='button'
                  aria-pressed={active}
                  disabled={!file}
                  onClick={() => changeDetail(option.value)}
                  className={`w-full rounded-2xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? 'border-amber-400 bg-amber-50/60'
                      : 'border-border bg-surface hover:border-stone-300 hover:bg-stone-50'
                  }`}>
                  <span
                    className={`block text-sm font-medium ${
                      active ? 'text-amber-900' : 'text-stone-700'
                    }`}>
                    {t(option.labelKey)}
                  </span>
                  <span className='mt-0.5 block text-sm leading-snug text-stone-500'>
                    {t(option.hintKey)}
                  </span>
                </button>
              )
            })}
          </div>

          <p className='mt-4 text-sm font-medium text-stone-600'>
            {t('sketchFramingTitle')}
          </p>
          <div
            role='group'
            aria-label={t('sketchFramingTitle')}
            className='mt-2 grid grid-cols-2 gap-2'>
            {FRAMING_OPTIONS.map((option) => {
              const active = framing === option.value
              return (
                <button
                  key={option.value}
                  type='button'
                  aria-pressed={active}
                  disabled={!file}
                  onClick={() => changeFraming(option.value)}
                  className={`rounded-2xl border px-3 py-2.5 text-center text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? 'border-amber-400 bg-amber-50/60 text-amber-900'
                      : 'border-border bg-surface text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                  }`}>
                  {t(option.labelKey)}
                </button>
              )
            })}
          </div>
          <p className='mt-2 text-sm leading-relaxed text-stone-500'>
            {t('sketchFramingHint')}
          </p>

          <a
            href={hasSketch ? (sketchUrl ?? undefined) : undefined}
            download='chan-dung-net-ve.png'
            aria-disabled={!hasSketch}
            tabIndex={hasSketch ? 0 : -1}
            onClick={(event) => {
              if (!hasSketch) event.preventDefault()
            }}
            className={`btn-outline mt-4 w-full ${
              hasSketch ? '' : 'pointer-events-none opacity-50'
            }`}>
            <Download aria-hidden='true' className='size-4' />
            {t('sketchDownload')}
          </a>
        </section>

        <section className='rounded-3xl border border-border bg-surface p-5'>
          <div className='flex items-center gap-3'>
            <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-medium text-amber-800'>
              3
            </span>
            <h2 className='text-base font-semibold text-stone-800'>
              {t('sketchStep3')}
            </h2>
          </div>

          <div className='mt-4 space-y-3'>
            {!canEdit ? (
              <p className='rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm leading-relaxed text-amber-900'>
                {t('sketchApplyNoPermission')}
              </p>
            ) : persons.length === 0 ? (
              <p className='rounded-xl border border-border bg-stone-50/60 p-3 text-sm leading-relaxed text-stone-600'>
                {t('sketchApplyNoMembers')}
              </p>
            ) : (
              <>
                {treeName && (
                  <p className='text-sm leading-relaxed text-stone-500'>
                    {t('sketchTreeScope', { name: treeName })}
                  </p>
                )}
                <PersonSelector
                  persons={persons}
                  selectedId={selectedPersonId}
                  onSelect={handleSelectPerson}
                  placeholder={t('sketchChooseMember')}
                  label={t('sketchChooseMember')}
                  className='w-full'
                />
                <button
                  type='button'
                  onClick={() => void handleApply()}
                  disabled={
                    !hasSketch || !selectedPersonId || applying || generating
                  }
                  className='btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-50'>
                  {applying ? (
                    <Loader2
                      aria-hidden='true'
                      className='size-4 animate-spin'
                    />
                  ) : (
                    <PenLine aria-hidden='true' className='size-4' />
                  )}
                  {applying ? t('sketchApplying') : t('sketchApplyButton')}
                </button>
              </>
            )}

            {applyError && (
              <p
                role='alert'
                className='rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800'>
                {applyError}
              </p>
            )}
            {applyNotice && (
              <p
                role='status'
                className='rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700'>
                {applyNotice}
              </p>
            )}
          </div>
        </section>

        <section className='rounded-3xl border border-border bg-stone-50/60 p-5'>
          <div className='flex items-center gap-2'>
            <Lightbulb aria-hidden='true' className='size-4 text-amber-700' />
            <h2 className='text-base font-semibold text-stone-800'>
              {t('sketchTipsTitle')}
            </h2>
          </div>
          <ul className='mt-3 space-y-2'>
            {[t('sketchTip1'), t('sketchTip2'), t('sketchTip3')].map(
              (tip, index) => (
                <li
                  key={index}
                  className='flex items-start gap-2.5 text-sm leading-relaxed text-stone-600'>
                  <span
                    aria-hidden='true'
                    className='mt-2 size-1.5 shrink-0 rounded-full bg-tertiary/70'
                  />
                  <span>{tip}</span>
                </li>
              )
            )}
          </ul>
          <div className='mt-4 flex gap-2.5 rounded-2xl border border-border bg-surface p-3.5 text-sm leading-relaxed text-stone-600'>
            <ShieldCheck
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0 text-tertiary'
            />
            <p>{t('sketchPrivacyNote')}</p>
          </div>
        </section>
      </div>
    </div>
  )
}
