import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { team } from '@/lib/team'

export function TeamSection() {
  return (
    <Section className="field-dark" aria-labelledby="equipa">
      <h2 id="equipa" className="sr-only">
        A equipa
      </h2>
      <ul className="flex flex-col gap-14">
        {team.map((member) => (
          <TeamMember key={member.name} member={member} />
        ))}
      </ul>
    </Section>
  )
}

function TeamMember({ member: { name, role, background, licence } }) {
  return (
    <li className="grid gap-x-16 gap-y-6 lg:grid-cols-[7fr_5fr]">
      <div>
        <h3 className="mb-3 font-display text-heading-1">{name}</h3>
        <p className="text-lead">{role}</p>
      </div>
      <div className="flex max-w-reading flex-col gap-4 text-lead">
        <p>{background}</p>
        {licence && <Licence licence={licence} />}
      </div>
    </li>
  )
}

function Licence({ licence: { number, registerUrl } }) {
  return (
    <p className="text-body">
      Cédula profissional N.º <span className="tabular-nums">{number}</span>.{' '}
      <Link href={registerUrl} className="inline-block py-3">
        Consultar o registo da Ordem
      </Link>
    </p>
  )
}
