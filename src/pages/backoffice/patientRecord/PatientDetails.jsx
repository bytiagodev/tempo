import { Link } from '@/components/Link'
import { emailHref, formatMobilePhone, phoneHref } from '@/lib/contactLinks'
import { Detail, DetailList } from '@/pages/backoffice/DetailList'

const contactLinkClasses = 'inline-flex min-h-10 items-center wrap-anywhere'

function Missing({ children }) {
  return <span className="text-ink-muted">{children}</span>
}

export function ContactDetails({ patient }) {
  const email = patient.email?.trim()

  return (
    <section aria-labelledby="contactos">
      <h2 id="contactos" className="mb-2 font-bold">
        Contactos
      </h2>
      <DetailList>
        <Detail term="Telemóvel">
          <Link
            href={phoneHref(patient.phone)}
            className={`${contactLinkClasses} tabular-nums`}
          >
            {formatMobilePhone(patient.phone)}
          </Link>
        </Detail>
        <Detail term="Email">
          {email ? (
            <Link href={emailHref(email)} className={contactLinkClasses}>
              {email}
            </Link>
          ) : (
            <Missing>Sem email</Missing>
          )}
        </Detail>
        <Detail term="NIF">
          {patient.nif ? (
            <span className="tabular-nums">{patient.nif}</span>
          ) : (
            <Missing>Sem NIF</Missing>
          )}
        </Detail>
      </DetailList>
    </section>
  )
}

export function InternalNote({ note }) {
  return (
    <section aria-labelledby="nota-interna">
      <h2 id="nota-interna" className="mb-2 font-bold">
        Nota interna
      </h2>
      {note?.trim() ? (
        <p className="border-y border-border py-2 wrap-anywhere whitespace-pre-wrap">
          {note}
        </p>
      ) : (
        <p className="text-ink-muted">Sem nota interna.</p>
      )}
    </section>
  )
}
