import { useSignOut } from '@/hooks/useSignOut'
import { signOutMessages } from '@/lib/signOutMessages'

export function SignOutButton() {
  const { signOut, isSigningOut, hasFailed } = useSignOut()

  return (
    <div>
      <button
        type="button"
        aria-disabled={isSigningOut || undefined}
        aria-busy={isSigningOut || undefined}
        onClick={signOut}
        className="-mx-2 min-h-11 cursor-pointer rounded-control px-2 font-bold underline decoration-2 underline-offset-4 hover:bg-background-alt aria-disabled:cursor-wait aria-disabled:text-ink-muted"
      >
        {isSigningOut ? signOutMessages.waiting : 'Sair'}
      </button>
      <div role="alert">
        {hasFailed && (
          <p className="max-w-60 text-small font-bold text-danger">
            {signOutMessages.failed}
          </p>
        )}
      </div>
    </div>
  )
}
