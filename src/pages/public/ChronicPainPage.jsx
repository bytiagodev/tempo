import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { chronicPainPage } from '@/lib/publicPages'
import { CallFirst } from '@/pages/public/chronic-pain/CallFirst'
import { ChronicPainHero } from '@/pages/public/chronic-pain/ChronicPainHero'
import { ComingWithFamily } from '@/pages/public/chronic-pain/ComingWithFamily'
import { EverydayPain } from '@/pages/public/chronic-pain/EverydayPain'
import { GentleSessions } from '@/pages/public/chronic-pain/GentleSessions'

export function ChronicPainPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle(chronicPainPage.label)}
        description="Para quem tem uma dor que dura há meses, ou procura ajuda para a mãe ou para o pai. Ligue e pergunte como são as sessões, ou marque online."
        path={chronicPainPage.path}
      />
      <ChronicPainHero />
      <EverydayPain />
      <GentleSessions />
      <ComingWithFamily />
      <CallFirst />
    </>
  )
}
