import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { usePromiseValue } from '@/hooks/usePromiseValue'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { buildPageTitle } from '@/lib/pageTitle'
import { sportsInjuriesPage } from '@/lib/publicPages'
import { BookAssessment } from '@/pages/public/sports-injuries/BookAssessment'
import { RecoveryTime } from '@/pages/public/sports-injuries/RecoveryTime'
import { ReturnToTraining } from '@/pages/public/sports-injuries/ReturnToTraining'
import { SportsInjuriesHero } from '@/pages/public/sports-injuries/SportsInjuriesHero'
import { TreatedInjuries } from '@/pages/public/sports-injuries/TreatedInjuries'

export function SportsInjuriesPage() {
  const { firstVisitData } = useLoaderData()
  const settledData = usePromiseValue(firstVisitData, null)
  const { firstVisit } = settledData ?? homeDataUnavailable

  return (
    <>
      <PageMetadata
        title={buildPageTitle(sportsInjuriesPage.label)}
        description="Entorse, rotura muscular ou joelho que dói a correr. Veja as próximas vagas para avaliação e prepare o regresso ao treino."
        path={sportsInjuriesPage.path}
      />
      <SportsInjuriesHero
        firstVisit={firstVisit}
        isLoading={settledData === null}
      />
      <TreatedInjuries />
      <ReturnToTraining />
      <RecoveryTime />
      <BookAssessment />
    </>
  )
}
