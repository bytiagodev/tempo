import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { clinicPage } from '@/lib/publicPages'
import { BookingClose } from '@/pages/public/clinic/BookingClose'
import { ClinicOpening } from '@/pages/public/clinic/ClinicOpening'
import { GettingThere } from '@/pages/public/clinic/GettingThere'
import { HowWeWork } from '@/pages/public/clinic/HowWeWork'
import { TeamSection } from '@/pages/public/clinic/TeamSection'

export function ClinicPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle(clinicPage.label)}
        description="A clínica nos Carvalhos, em Vila Nova de Gaia: como se trabalha, quem são os fisioterapeutas e como chegar."
        path={clinicPage.path}
      />
      <ClinicOpening />
      <HowWeWork />
      <TeamSection />
      <GettingThere />
      <BookingClose />
    </>
  )
}
