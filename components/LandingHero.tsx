'use client'

import { m, Variants } from 'framer-motion'
import { ArrowRight, Network, ShieldCheck, Sparkles, Users } from 'lucide-react'
import Link from 'next/link'

import { useI18n } from '@/lib/i18n/useI18n'

const fadeIn: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  }
}

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 }
  }
}

interface LandingHeroProps {
  siteName: string
}

export default function LandingHero({ siteName }: LandingHeroProps) {
  const { t } = useI18n()
  const features = [
    {
      icon: <Users className='size-5 text-amber-600' />,
      title: t('featureMembers'),
      desc: t('featureMembersDescription')
    },
    {
      icon: <Network className='size-5 text-amber-600' />,
      title: t('featureTree'),
      desc: t('featureTreeDescription')
    },
    {
      icon: <ShieldCheck className='size-5 text-amber-600' />,
      title: t('featureSecurity'),
      desc: t('featureSecurityDescription')
    }
  ]

  return (
    <m.div
      className='relative z-10 w-full max-w-3xl space-y-14 text-center'
      initial='hidden'
      animate='visible'
      variants={staggerContainer}>
      <m.div className='flex flex-col items-center space-y-5' variants={fadeIn}>
        <div className='inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium text-amber-700'>
          <Sparkles className='size-4 text-amber-500' />
          {t('landingBadge')}
        </div>

        <h1 className='max-w-2xl font-serif text-4xl leading-[1.15] font-semibold text-stone-900 sm:text-5xl'>
          {siteName}
        </h1>

        <p className='mx-auto max-w-xl text-sm leading-relaxed text-stone-600'>
          {t('landingDescription')}
        </p>
      </m.div>

      <m.div className='flex justify-center' variants={fadeIn}>
        <Link
          href='/login'
          className='inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-medium text-surface transition-colors duration-200 hover:bg-stone-700'>
          {t('landingCta')}
          <ArrowRight className='size-4' />
        </Link>
      </m.div>

      <m.div
        className='grid grid-cols-1 gap-6 border-t border-border pt-10 text-left md:grid-cols-3 md:gap-8'
        variants={staggerContainer}>
        {features.map((feature) => (
          <m.div
            key={feature.title}
            variants={fadeIn}
            className='flex flex-col'>
            <div className='mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-amber-50'>
              {feature.icon}
            </div>
            <h2 className='mb-1.5 text-base font-semibold text-stone-800'>
              {feature.title}
            </h2>
            <p className='text-sm leading-relaxed text-stone-600'>
              {feature.desc}
            </p>
          </m.div>
        ))}
      </m.div>
    </m.div>
  )
}
