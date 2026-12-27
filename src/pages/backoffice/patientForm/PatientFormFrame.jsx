import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function PatientFormFrame({ title, backLink, children }) {
  return (
    <div className="flex max-w-3xl flex-col gap-2 max-md:-mt-2">
      <PageMetadata title={buildPageTitle(title)} />
      {backLink}
      <PageHeading>{title}</PageHeading>
      <p className="mb-4 max-w-reading bg-background-alt px-4 py-2 text-small">
        Demonstração: use apenas dados inventados.
      </p>
      {children}
    </div>
  )
}
