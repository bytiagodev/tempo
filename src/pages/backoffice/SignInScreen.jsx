import { Container } from '@/components/Container'
import { Logo } from '@/components/Logo'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import { signInMessages } from '@/lib/signInMessages'

export const signInTitle = 'Entrar na gestão'

function bringIntoView(element) {
  element?.scrollIntoView({ block: 'nearest' })
}

function SignInFailure({ outcome }) {
  return (
    <div role="alert">
      {outcome && (
        <p
          ref={bringIntoView}
          className={`mb-6 scroll-my-4 ${dangerNoticeClasses}`}
        >
          {signInMessages[outcome]}
        </p>
      )}
    </div>
  )
}

export function SignInScreen({ outcome, children }) {
  return (
    <main className="min-h-[calc(100svh-2rem)]">
      <PageMetadata title={buildPageTitle(signInTitle)} />
      <Container className="grid content-start gap-x-16 gap-y-10 pt-8 pb-16 lg:grid-cols-[5fr_7fr] lg:pt-16 lg:pb-24">
        <div>
          <Logo />
          <h1 className="mt-10 font-display text-heading-2 lg:mt-24">
            {signInTitle}
          </h1>
        </div>
        <div className="max-w-md border-t-2 border-ink pt-6 lg:pt-8">
          <SignInFailure outcome={outcome} />
          {children}
        </div>
      </Container>
    </main>
  )
}
