import { Badge } from '@/components/Badge'
import { ButtonLink } from '@/components/ButtonLink'
import { Card } from '@/components/Card'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

const badges = [
  { variant: 'neutral', label: 'Rascunho' },
  { variant: 'info', label: 'Confirmada' },
  { variant: 'success', label: 'Chegou' },
  { variant: 'warning', label: 'Por confirmar' },
  { variant: 'danger', label: 'Faltou' },
]

export function LayoutSection() {
  return (
    <Section heading="Contentor, secções, cartões e etiquetas">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Contentor">
          <Container className="rounded-card field-accent py-4">
            <p>Contentor de conteúdo, até 1280 px.</p>
          </Container>
          <Container width="reading" className="rounded-card field-accent py-4">
            <p>Contentor de leitura, com cerca de 70 caracteres por linha.</p>
          </Container>
        </ShowcaseGroup>
        <ShowcaseGroup title="Secção">
          <Section heading="Secção simples" density="backoffice">
            <p>Conteúdo de uma secção simples.</p>
          </Section>
          <Section
            heading="Secção em banda"
            density="backoffice"
            background="alt"
          >
            <p>Conteúdo de uma secção em banda.</p>
          </Section>
          <Section
            heading="Secção em campo de cor"
            density="backoffice"
            background="accent"
          >
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2 pb-4">
              <ButtonLink to="/marcar">Marcar consulta</ButtonLink>
              <Link to="/precos-e-contactos">Preços e contactos</Link>
            </div>
          </Section>
          <div className="field-dark">
            <Section heading="Campo escuro" density="backoffice">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2 pb-4">
                <ButtonLink to="/marcar">Marcar consulta</ButtonLink>
                <Link to="/precos-e-contactos">Preços e contactos</Link>
              </div>
            </Section>
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Cartão">
          <div className="grid gap-6 md:grid-cols-2">
            <Card heading="Cartão público">
              <p>
                Texto de apoio do cartão, com o espaçamento definido por quem o
                usa.
              </p>
              <p className="mt-4">
                <Link to="/marcar">Marcar consulta</Link>
              </p>
            </Card>
            <Card heading="Cartão backoffice" density="backoffice">
              <p className="text-body-ui">Consulta das 10:00, Carvalhos.</p>
            </Card>
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Etiqueta">
          <ul className="flex flex-wrap gap-3">
            {badges.map((badge) => (
              <li key={badge.variant}>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </li>
            ))}
          </ul>
        </ShowcaseGroup>
      </div>
    </Section>
  )
}
