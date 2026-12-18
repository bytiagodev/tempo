import { useRevalidator } from 'react-router'
import { Button } from '@/components/Button'

export function DashboardUnavailable() {
  const revalidator = useRevalidator()

  return (
    <div className="max-w-reading">
      <p className="mb-6">Não foi possível carregar as consultas.</p>
      <Button
        variant="secondary"
        density="backoffice"
        loading={revalidator.state === 'loading'}
        loadingLabel="A carregar"
        onClick={() => revalidator.revalidate()}
      >
        Tentar de novo
      </Button>
    </div>
  )
}
