import { SignOutButton } from '@/pages/backoffice/SignOutButton'

export function BackofficeAccount({ staff }) {
  return (
    <section
      aria-label="Conta"
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
    >
      {staff && (
        <p className="min-w-0 font-bold break-words">{staff.fullName}</p>
      )}
      <SignOutButton />
    </section>
  )
}
