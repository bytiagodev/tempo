import { useSearchParams } from 'react-router'
import { useSignIn } from '@/hooks/useSignIn'
import { returnQueryName } from '@/lib/returnAddress'
import { SignInForm } from '@/pages/backoffice/SignInForm'
import { SignInScreen } from '@/pages/backoffice/SignInScreen'

export function SignInPage() {
  const signIn = useSignIn()
  const [searchParams] = useSearchParams()

  return (
    <SignInScreen outcome={signIn.outcome}>
      <SignInForm
        signIn={signIn}
        returnAddress={searchParams.get(returnQueryName)}
      />
    </SignInScreen>
  )
}
