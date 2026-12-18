import { useSignIn } from '@/hooks/useSignIn'
import { DemoProfiles } from '@/pages/backoffice/DemoProfiles'
import { SignInForm } from '@/pages/backoffice/SignInForm'
import { SignInScreen } from '@/pages/backoffice/SignInScreen'

export function DemoSignInPage() {
  const signIn = useSignIn()

  return (
    <SignInScreen outcome={signIn.outcome}>
      <DemoProfiles signIn={signIn} />
      <SignInForm signIn={signIn} />
    </SignInScreen>
  )
}
