import { Container } from '@/components/Container'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { ActionsSection } from '@/pages/designSystem/ActionsSection'
import { BrandSection } from '@/pages/designSystem/BrandSection'
import { ColourSection } from '@/pages/designSystem/ColourSection'
import { FoundationsSection } from '@/pages/designSystem/FoundationsSection'
import { FormSection } from '@/pages/designSystem/FormSection'
import { LayoutSection } from '@/pages/designSystem/LayoutSection'
import { OverlaySection } from '@/pages/designSystem/OverlaySection'
import { TypeSection } from '@/pages/designSystem/TypeSection'

export function DesignSystemPage() {
  return (
    <>
      <title>Sistema de design · Tempo Fisioterapia</title>
      <meta name="robots" content="noindex" />
      <SiteHeader />
      <main>
        <Container className="pt-12 md:pt-16">
          <h1 className="font-display text-heading-1">Sistema de design</h1>
          <p className="mt-4 text-lead">
            Tokens e componentes do site e do backoffice, em todos os estados.
          </p>
        </Container>
        <BrandSection />
        <ColourSection />
        <TypeSection />
        <FoundationsSection />
        <ActionsSection />
        <FormSection />
        <LayoutSection />
        <OverlaySection />
      </main>
      <SiteFooter />
    </>
  )
}
