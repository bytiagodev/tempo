import { Button } from '@/components/Button'

const profiles = [
  { key: 'admin', label: 'Entrar como Joana' },
  { key: 'reception', label: 'Entrar como receção' },
]

export function DemoProfiles({ signIn }) {
  return (
    <section className="mb-8 border-b border-border pb-8">
      <p className="mb-4">
        Demonstração com dados fictícios. Escolha um perfil para entrar. Os
        dados são repostos todas as noites.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        {profiles.map((profile) => (
          <Button
            key={profile.key}
            variant="secondary"
            loading={signIn.sendingProfile === profile.key}
            loadingLabel="A entrar"
            aria-disabled={signIn.isSending || undefined}
            onClick={() => signIn.send({ profile: profile.key })}
          >
            {profile.label}
          </Button>
        ))}
      </div>
    </section>
  )
}
