import { useSignIn } from '@/hooks/useSignIn'
import { SignInForm } from '@/pages/backoffice/SignInForm'
import { SignInScreen } from '@/pages/backoffice/SignInScreen'

export function SignInPage() {
  const signIn = useSignIn()

  return (
    <SignInScreen outcome={signIn.outcome}>
      <SignInForm signIn={signIn} />
    </SignInScreen>
  )
}
