'use client'

import {
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  Smartphone
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import config from '@/app/config'
import { useTree } from '@/components/TreeProvider'
import { useUser } from '@/components/UserProvider'
import { useI18n } from '@/lib/i18n/useI18n'

interface Enrollment {
  factorId: string
  qrCode: string
  secret: string
}

export default function AccountSecurity() {
  const { t } = useI18n()
  const router = useRouter()
  const { user, profile, supabase, treeRole } = useUser()
  const { activeTree } = useTree()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)

  const [verifiedFactors, setVerifiedFactors] = useState<
    Array<{ id: string; friendly_name?: string; created_at: string }>
  >([])
  const [mfaLoading, setMfaLoading] = useState(true)
  const [mfaBusy, setMfaBusy] = useState(false)
  const [mfaError, setMfaError] = useState<string | null>(null)
  const [mfaNotice, setMfaNotice] = useState<string | null>(null)
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [enrollCode, setEnrollCode] = useState('')

  const [signOutBusy, setSignOutBusy] = useState(false)

  const fetchVerifiedFactors = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) {
      return { error: true, factors: [] }
    }
    return {
      error: false,
      factors: (data?.totp ?? []).filter(
        (factor) => factor.status === 'verified'
      )
    }
  }, [supabase])

  useEffect(() => {
    let active = true
    fetchVerifiedFactors().then((result) => {
      if (!active) return
      if (result.error) {
        setMfaError(t('mfaLoadError'))
        setVerifiedFactors([])
      } else {
        setVerifiedFactors(result.factors)
      }
      setMfaLoading(false)
    })
    return () => {
      active = false
    }
  }, [fetchVerifiedFactors, t])

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordNotice(null)

    if (!currentPassword) {
      setPasswordError(t('currentPasswordRequired'))
      return
    }
    if (newPassword.length < 8) {
      setPasswordError(t('passwordTooShort'))
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('passwordMismatch'))
      return
    }
    if (!user?.email) {
      setPasswordError(t('unexpectedError'))
      return
    }

    setPasswordBusy(true)
    try {
      // Re-check the current password before changing it on this session.
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      })
      if (verifyError) {
        setPasswordError(t('currentPasswordIncorrect'))
        return
      }
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      })
      if (updateError) {
        setPasswordError(t('passwordUpdateError'))
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordNotice(t('passwordUpdated'))
    } catch (err) {
      console.error(err)
      setPasswordError(t('unexpectedError'))
    } finally {
      setPasswordBusy(false)
    }
  }

  const handleStartEnroll = async () => {
    setMfaError(null)
    setMfaNotice(null)
    setMfaBusy(true)
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: config.siteName,
        friendlyName: `${config.siteName} ${Date.now()}`
      })
      if (error || !data) {
        setMfaError(t('mfaSetupError'))
        return
      }
      const totp = 'totp' in data ? data.totp : null
      if (!totp) {
        setMfaError(t('mfaSetupError'))
        return
      }
      setEnrollment({
        factorId: data.id,
        qrCode: totp.qr_code,
        secret: totp.secret
      })
      setEnrollCode('')
    } catch (err) {
      console.error(err)
      setMfaError(t('mfaSetupError'))
    } finally {
      setMfaBusy(false)
    }
  }

  const handleCancelEnroll = async () => {
    if (!enrollment) return
    setMfaBusy(true)
    try {
      await supabase.auth.mfa.unenroll({ factorId: enrollment.factorId })
    } catch (err) {
      console.error(err)
    } finally {
      setEnrollment(null)
      setEnrollCode('')
      setMfaBusy(false)
    }
  }

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!enrollment) return
    setMfaError(null)
    setMfaNotice(null)
    if (enrollCode.trim().length < 6) {
      setMfaError(t('mfaInvalidCode'))
      return
    }
    setMfaBusy(true)
    try {
      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId: enrollment.factorId })
      if (challengeError || !challenge) {
        setMfaError(t('mfaSetupError'))
        return
      }
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: enrollment.factorId,
        challengeId: challenge.id,
        code: enrollCode.trim()
      })
      if (verifyError) {
        setMfaError(t('mfaInvalidCode'))
        return
      }
      setEnrollment(null)
      setEnrollCode('')
      setMfaNotice(t('mfaEnabledSuccess'))
      const result = await fetchVerifiedFactors()
      if (!result.error) setVerifiedFactors(result.factors)
      router.refresh()
    } catch (err) {
      console.error(err)
      setMfaError(t('mfaSetupError'))
    } finally {
      setMfaBusy(false)
    }
  }

  const handleDisableMfa = async (factorId: string) => {
    if (!window.confirm(t('mfaDisableConfirm'))) return
    setMfaError(null)
    setMfaNotice(null)
    setMfaBusy(true)
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId })
      if (error) {
        setMfaError(t('mfaDisableError'))
        return
      }
      setMfaNotice(t('mfaDisabledSuccess'))
      const result = await fetchVerifiedFactors()
      if (!result.error) setVerifiedFactors(result.factors)
      router.refresh()
    } catch (err) {
      console.error(err)
      setMfaError(t('mfaDisableError'))
    } finally {
      setMfaBusy(false)
    }
  }

  const handleSignOutAll = async () => {
    if (!window.confirm(t('signOutAllConfirm'))) return
    setSignOutBusy(true)
    try {
      await supabase.auth.signOut({ scope: 'global' })
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error(err)
      setSignOutBusy(false)
    }
  }

  return (
    <div className='space-y-8'>
      <div>
        <h1 className='title'>{t('accountSecurity')}</h1>
        <p className='mt-2 max-w-2xl text-sm text-stone-500'>
          {t('accountSecurityDescription')}
        </p>
      </div>

      <section className='card-feature p-6'>
        <div className='mb-4 flex items-start gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
            <ShieldCheck className='size-5' />
          </div>
          <div className='min-w-0'>
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('accountInfoTitle')}
            </h2>
            <dl className='mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2'>
              <div>
                <dt className='text-stone-500'>{t('email')}</dt>
                <dd className='font-medium text-stone-800'>{user?.email}</dd>
              </div>
              <div>
                <dt className='text-stone-500'>{t('treeActiveBadge')}</dt>
                <dd className='font-medium text-stone-800'>
                  {activeTree?.name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className='text-stone-500'>{t('role')}</dt>
                <dd className='font-medium text-stone-800'>
                  {treeRole === 'admin'
                    ? t('treeRoleAdmin')
                    : treeRole === 'editor'
                      ? t('treeRoleEditor')
                      : profile?.role === 'admin'
                        ? t('treeRoleAdmin')
                        : t('treeRoleMember')}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className='card-feature p-6'>
        <div className='mb-4 flex items-start gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
            <KeyRound className='size-5' />
          </div>
          <div>
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('changePasswordTitle')}
            </h2>
            <p className='mt-1 text-sm text-stone-500'>
              {t('changePasswordDescription')}
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-3'>
            <label className='block text-sm'>
              <span className='mb-1.5 block font-medium text-stone-600'>
                {t('currentPassword')}
              </span>
              <input
                type='password'
                autoComplete='current-password'
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className='input w-full'
              />
            </label>
            <label className='block text-sm'>
              <span className='mb-1.5 block font-medium text-stone-600'>
                {t('newPassword')}
              </span>
              <input
                type='password'
                autoComplete='new-password'
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className='input w-full'
              />
            </label>
            <label className='block text-sm'>
              <span className='mb-1.5 block font-medium text-stone-600'>
                {t('confirmPassword')}
              </span>
              <input
                type='password'
                autoComplete='new-password'
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className='input w-full'
              />
            </label>
          </div>

          {passwordError && (
            <p
              role='alert'
              className='rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600'>
              {passwordError}
            </p>
          )}
          {passwordNotice && (
            <p
              role='status'
              className='rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700'>
              {passwordNotice}
            </p>
          )}

          <button
            type='submit'
            disabled={passwordBusy}
            className='btn-primary disabled:opacity-60'>
            {passwordBusy ? t('loading') : t('updatePasswordButton')}
          </button>
        </form>
      </section>

      <section className='card-feature p-6'>
        <div className='mb-4 flex items-start gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
            <Smartphone className='size-5' />
          </div>
          <div>
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('mfaTitle')}
            </h2>
            <p className='mt-1 text-sm text-stone-500'>{t('mfaDescription')}</p>
          </div>
        </div>

        {mfaError && (
          <p
            role='alert'
            className='mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600'>
            {mfaError}
          </p>
        )}
        {mfaNotice && (
          <p
            role='status'
            className='mb-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700'>
            {mfaNotice}
          </p>
        )}

        {mfaLoading ? (
          <p className='text-sm text-stone-500'>{t('loading')}</p>
        ) : enrollment ? (
          <div className='space-y-4'>
            <h3 className='font-semibold text-stone-800'>
              {t('mfaSetupTitle')}
            </h3>
            <p className='text-sm text-stone-600'>{t('mfaScanQr')}</p>
            <div className='flex flex-col gap-5 sm:flex-row sm:items-start'>
              {enrollment.qrCode && (
                // Supabase returns the QR code as a data URL.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={enrollment.qrCode}
                  alt={t('mfaQrAlt')}
                  className='size-44 rounded-2xl border border-border bg-white p-2'
                />
              )}
              <div className='min-w-0 space-y-2 text-sm'>
                <p className='text-stone-600'>{t('mfaManualKey')}</p>
                <code className='block rounded-xl bg-stone-100 px-3 py-2 font-mono text-xs break-all text-stone-800'>
                  {enrollment.secret}
                </code>
              </div>
            </div>
            <form
              onSubmit={handleVerifyEnroll}
              className='flex flex-col gap-2 sm:flex-row'>
              <input
                type='text'
                inputMode='numeric'
                autoComplete='one-time-code'
                required
                placeholder='123456'
                value={enrollCode}
                onChange={(e) => setEnrollCode(e.target.value)}
                className='input sm:max-w-48'
                aria-label={t('mfaCode')}
              />
              <button
                type='submit'
                disabled={mfaBusy}
                className='btn-primary flex items-center gap-1.5 disabled:opacity-60'>
                <CheckCircle2 className='size-4' />
                {mfaBusy ? t('loading') : t('mfaVerifyButton')}
              </button>
              <button
                type='button'
                disabled={mfaBusy}
                onClick={handleCancelEnroll}
                className='btn'>
                {t('cancel')}
              </button>
            </form>
          </div>
        ) : verifiedFactors.length > 0 ? (
          <div className='space-y-3'>
            <p className='flex items-center gap-2 text-sm font-medium text-emerald-700'>
              <CheckCircle2 className='size-4' />
              {t('mfaEnabled')}
            </p>
            {verifiedFactors.map((factor) => (
              <div
                key={factor.id}
                className='flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between'>
                <div className='text-sm'>
                  <p className='font-medium text-stone-800'>
                    {factor.friendly_name || t('mfaAuthenticator')}
                  </p>
                  <p className='text-xs text-stone-500'>
                    {new Date(factor.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type='button'
                  disabled={mfaBusy}
                  onClick={() => handleDisableMfa(factor.id)}
                  className='btn text-red-600 hover:bg-red-50 disabled:opacity-60'>
                  {t('mfaDisable')}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className='space-y-4'>
            <p className='text-sm text-stone-600'>{t('mfaNotEnabled')}</p>
            <button
              type='button'
              disabled={mfaBusy}
              onClick={handleStartEnroll}
              className='btn-primary flex items-center gap-1.5 disabled:opacity-60'>
              <ShieldCheck className='size-4' />
              {mfaBusy ? t('loading') : t('mfaEnable')}
            </button>
          </div>
        )}
      </section>

      <section className='card-feature p-6'>
        <div className='mb-4 flex items-start gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700'>
            <LogOut className='size-5' />
          </div>
          <div>
            <h2 className='font-serif text-xl font-semibold text-stone-800'>
              {t('sessionsTitle')}
            </h2>
            <p className='mt-1 text-sm text-stone-500'>
              {t('sessionsDescription')}
            </p>
          </div>
        </div>
        <button
          type='button'
          disabled={signOutBusy}
          onClick={handleSignOutAll}
          className='btn flex items-center gap-1.5 text-red-600 hover:bg-red-50 disabled:opacity-60'>
          <LogOut className='size-4' />
          {signOutBusy ? t('loading') : t('signOutAll')}
        </button>
      </section>
    </div>
  )
}
