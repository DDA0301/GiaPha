'use client'

import { m } from 'framer-motion'
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import {
  AuthAlerts,
  AuthBackgroundDecor,
  AuthField
} from '@/components/auth/AuthFormParts'
import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n/useI18n'
import { authErrorKey } from '@/utils/authErrors'
import { createClient } from '@/utils/supabase/client'

export default function ResetPasswordPage() {
  const { t } = useI18n()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [hasSession, setHasSession] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) setHasSession(Boolean(data.user))
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (password.length < 8) {
      setError(t('passwordTooShort'))
      return
    }
    if (password !== confirm) {
      setError(t('passwordMismatch'))
      return
    }

    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password
      })
      if (updateError) {
        setError(t(authErrorKey(updateError)))
        return
      }
      setSuccess(t('passwordUpdated'))
      setPassword('')
      setConfirm('')
      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 900)
    } catch (err) {
      console.error(err)
      setError(t('unexpectedError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-neutral select-none selection:bg-amber-200 selection:text-amber-900'>
      <AuthBackgroundDecor />

      <header className='relative z-20 flex w-full items-center justify-between gap-3 px-4 pt-6 sm:px-6'>
        <Link
          href='/login'
          className='group flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-stone-600 transition-colors duration-200 hover:border-stone-300 hover:text-stone-900 sm:px-5'>
          <ArrowLeft className='size-4 transition-transform group-hover:-translate-x-1' />
          {t('login')}
        </Link>
        <LanguageSwitcher />
      </header>

      <div className='relative z-10 flex w-full flex-1 items-center justify-center px-4 py-12'>
        <m.div
          className='relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-surface p-8 sm:p-10'
          initial={{ opacity: 0, scale: 0.98, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}>
          <div className='mb-8 text-center'>
            <div className='mb-5 inline-flex items-center justify-center rounded-2xl bg-amber-50 p-3.5'>
              <ShieldCheck className='size-8 text-amber-600' />
            </div>
            <h1 className='font-serif text-2xl font-semibold text-stone-900 sm:text-3xl'>
              {t('resetPasswordTitle')}
            </h1>
            <p className='mt-3 text-sm font-medium text-stone-500'>
              {t('resetPasswordDescription')}
            </p>
          </div>

          {checking ? (
            <p className='text-center text-sm text-stone-500'>{t('loading')}</p>
          ) : !hasSession ? (
            <div className='space-y-4 text-center'>
              <p
                role='alert'
                className='rounded-xl border border-red-100/50 bg-red-50 p-3 text-sm font-medium text-red-700'>
                {t('resetLinkInvalid')}
              </p>
              <Link href='/login' className='btn inline-flex'>
                {t('backToLogin')}
              </Link>
            </div>
          ) : (
            <form className='space-y-5' onSubmit={handleSubmit}>
              <div className='space-y-4'>
                <AuthField
                  id='new-password'
                  label={t('newPassword')}
                  icon={<KeyRound className='size-5' />}
                  type='password'
                  autoComplete='new-password'
                  required
                  placeholder={t('passwordPlaceholder')}
                  value={password}
                  onChange={setPassword}
                />
                <AuthField
                  id='confirm-new-password'
                  label={t('confirmPassword')}
                  icon={<KeyRound className='size-5' />}
                  type='password'
                  autoComplete='new-password'
                  required
                  placeholder={t('confirmPasswordPlaceholder')}
                  value={confirm}
                  onChange={setConfirm}
                />
              </div>
              <AuthAlerts error={error} successMessage={success} />
              <button
                type='submit'
                disabled={loading}
                className='w-full rounded-xl border border-stone-800 bg-stone-900 px-4 py-4 text-sm font-medium text-white transition duration-300 hover:bg-stone-800 disabled:cursor-wait disabled:opacity-70'>
                {loading ? t('loading') : t('saveNewPassword')}
              </button>
            </form>
          )}
        </m.div>
      </div>

      <Footer className='relative z-10 mt-auto border-none bg-transparent' />
    </div>
  )
}
