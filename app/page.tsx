import Footer from '@/components/Footer'
import JsonLd from '@/components/JsonLd'
import LandingHero from '@/components/LandingHero'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { getServerTranslations } from '@/lib/i18n/server'
import { websiteJsonLd } from '@/lib/jsonLd'
import { publicPageMetadata } from '@/lib/metadata'

import config from './config'

export async function generateMetadata() {
  const { t, locale } = await getServerTranslations()
  return publicPageMetadata({
    description: t('landingDescription'),
    path: '/',
    locale
  })
}

export default async function HomePage() {
  const { t, locale } = await getServerTranslations()
  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-neutral selection:bg-amber-200 selection:text-amber-900'>
      <JsonLd
        data={websiteJsonLd({ description: t('landingDescription'), locale })}
      />
      <div className='pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(720px_360px_at_50%_0%,#dcefeb,transparent)]'></div>

      <div className='absolute top-6 right-6 z-20'>
        <LanguageSwitcher />
      </div>

      <main className='relative z-10 flex w-full flex-1 flex-col items-center justify-center px-4 py-20 md:py-32'>
        <LandingHero siteName={config.siteName} />
      </main>

      <Footer className='relative z-10 border-none bg-transparent' />
    </div>
  )
}
