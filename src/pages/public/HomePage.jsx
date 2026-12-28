import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { PhysiotherapyJsonLd } from '@/components/PhysiotherapyJsonLd'
import { usePromiseValue } from '@/hooks/usePromiseValue'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { buildPageTitle } from '@/lib/pageTitle'
import { homePage } from '@/lib/publicPages'
import { ClinicSection } from '@/pages/public/home/ClinicSection'
import { FirstVisitSection } from '@/pages/public/home/FirstVisitSection'
import { HomeHero } from '@/pages/public/home/HomeHero'
import { PainAreaSection } from '@/pages/public/home/PainAreaSection'
import { TreatmentRoutes } from '@/pages/public/home/TreatmentRoutes'

export function HomePage() {
  const { homeData } = useLoaderData()
  const { services, offersPack, firstVisit } = usePromiseValue(
    homeData,
    homeDataUnavailable,
  )

  return (
    <>
      <PageMetadata
        title={buildPageTitle('Fisioterapia nos Carvalhos')}
        description="Clínica de fisioterapia nos Carvalhos, em Vila Nova de Gaia. Escolha onde dói, veja como é a primeira consulta, o preço e as próximas vagas, e marque online."
        path={homePage.path}
      />
      <PhysiotherapyJsonLd />
      <HomeHero firstVisit={firstVisit} />
      <PainAreaSection firstVisit={firstVisit} />
      <FirstVisitSection />
      <TreatmentRoutes />
      <ClinicSection services={services} offersPack={offersPack} />
    </>
  )
}
