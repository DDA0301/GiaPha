import type { Metadata } from 'next'

import AccountSecurity from '@/components/AccountSecurity'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('accountSecurity') }
}

export default function AccountPage() {
  return (
    <main className='relative flex w-full flex-1 flex-col overflow-auto bg-stone-50/50 pt-8'>
      <div className='relative z-10 mx-auto w-full max-w-3xl px-4 pb-8 sm:px-6 lg:px-8'>
        <AccountSecurity />
      </div>
    </main>
  )
}
