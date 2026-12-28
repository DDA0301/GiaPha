'use client'

import { m } from 'framer-motion'
import { ArrowLeft, Database, Settings, Terminal } from 'lucide-react'
import Link from 'next/link'

import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n/useI18n'

export default function MissingDBConfigPage() {
  const { t } = useI18n()

  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-neutral select-none selection:bg-amber-200 selection:text-amber-900'>
      <div className='pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(700px_340px_at_50%_0%,#dcefeb,transparent)]'></div>

      <div className='absolute top-6 right-6 z-20'>
        <LanguageSwitcher />
      </div>

      <div className='relative z-10 flex w-full flex-1 items-center justify-center px-4 py-12'>
        <m.div
          className='relative w-full max-w-2xl overflow-hidden rounded-3xl border border-red-100 bg-white p-8 sm:p-10'
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}>
          <div className='mb-6 flex items-center gap-4'>
            <div className='rounded-2xl bg-red-50 p-4 text-red-600'>
              <Database className='size-8' />
            </div>
            <div>
              <h2 className='text-2xl font-semibold text-stone-900 sm:text-3xl'>
                {t('dbMissingTitle')}
              </h2>
              <p className='font-medium text-stone-500'>
                {t('dbMissingDescription')}
              </p>
            </div>
          </div>

          <div className='space-y-6'>
            <div className='rounded-2xl border border-stone-200 bg-stone-50 p-6'>
              <h3 className='mb-4 flex items-center gap-2 font-semibold text-stone-900'>
                <Settings className='size-5 text-stone-500' />
                {t('troubleshooting')}
              </h3>

              <ol className='list-inside list-decimal space-y-4 text-stone-600'>
                <li className='leading-relaxed'>
                  {t('signInTo')}{' '}
                  <a
                    href='https://supabase.com/dashboard/project/_/settings/api-keys'
                    target='_blank'
                    rel='noopener noreferrer'
                    className='font-medium text-amber-600 hover:underline'>
                    Supabase Dashboard
                  </a>
                  .
                </li>
                <li className='leading-relaxed'>{t('getKeys')}</li>
                <li className='leading-relaxed'>{t('createEnv')}</li>
                <li className='leading-relaxed'>
                  {t('addConfig')}
                  <div className='mt-3 flex items-start gap-3 overflow-x-auto rounded-xl bg-stone-900 p-4 font-mono text-sm text-stone-100'>
                    <Terminal className='mt-0.5 size-5 shrink-0 text-stone-400' />
                    <pre>
                      <code>
                        {`NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your_supabase_anon_key`}
                      </code>
                    </pre>
                  </div>
                </li>
                <li className='leading-relaxed'>
                  {t('restartServer')} <code>npm run dev</code> ({t('orBunDev')}
                  ).
                </li>
              </ol>
            </div>

            <div className='flex justify-center pt-2'>
              <Link
                href='/'
                className='rounded-xl bg-amber-500 px-6 py-3 font-medium text-white shadow-sm transition-colors hover:bg-amber-600'>
                {t('reloadAfterConfig')}
              </Link>
            </div>
          </div>
        </m.div>
      </div>

      <Link
        href='/'
        className='absolute top-6 left-6 z-20 flex items-center gap-2 rounded-full border border-stone-200 bg-white/60 px-5 py-2.5 text-sm font-medium text-stone-500 transition-colors duration-300 hover:border-stone-300 hover:text-stone-900'>
        <ArrowLeft className='size-4' />
        {t('home')}
      </Link>

      <Footer className='relative z-10 mt-auto border-none bg-transparent' />
    </div>
  )
}
