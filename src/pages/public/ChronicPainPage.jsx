import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { chronicPainPage } from '@/lib/publicPages'
import { ChronicPainHero } from '@/pages/public/chronic-pain/ChronicPainHero'
import { ComingWithFamily } from '@/pages/public/chronic-pain/ComingWithFamily'
import { ContactSection } from '@/pages/public/chronic-pain/ContactSection'
import { EverydayPain } from '@/pages/public/chronic-pain/EverydayPain'
import { GentleSessions } from '@/pages/public/chronic-pain/GentleSessions'

export function ChronicPainPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle(chronicPainPage.label)}
        description="Fisioterapia para dor crónica nos Carvalhos. Saiba como são as sessões e marque para si ou para um familiar."
        path={chronicPainPage.path}
      />
      <ChronicPainHero />
      <EverydayPain />
      <GentleSessions />
      <ComingWithFamily />
      <ContactSection />
    </>
  )
}
