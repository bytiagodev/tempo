import { Button } from '@/components/Button'

function Value({ text }) {
  if (!text) return <span>vazio</span>

  return <span className="whitespace-pre-wrap">{text}</span>
}

export function FieldChange({ id, label, change, onUseCurrent }) {
  const isUpdated = change.kind === 'updated'

  return (
    <div className="flex flex-col items-start gap-2 bg-background-alt px-3 py-2 text-small">
      <p id={id} className="wrap-anywhere">
        {isUpdated ? (
          <>
            Alterado entretanto por outra pessoa. Antes:{' '}
            <Value text={change.previous} />
          </>
        ) : (
          <>
            Na ficha está agora: <Value text={change.current} />
          </>
        )}
      </p>
      {!isUpdated && (
        <Button
          variant="secondary"
          density="backoffice"
          className="bg-surface"
          aria-label={`Usar o da ficha: ${label}`}
          onClick={onUseCurrent}
        >
          Usar o da ficha
        </Button>
      )}
    </div>
  )
}
