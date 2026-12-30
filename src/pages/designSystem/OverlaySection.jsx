import { useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { Section } from '@/components/Section'
import { Toast } from '@/components/Toast'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

export function OverlaySection() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [toast, setToast] = useState(null)

  function showToast(event, variant, message) {
    setToast({ variant, message, trigger: event.currentTarget })
  }

  return (
    <Section heading="Janela e aviso">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Janela">
          <div>
            <Button variant="secondary" onClick={() => setIsDialogOpen(true)}>
              Abrir janela
            </Button>
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Aviso">
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={(event) =>
                showToast(event, 'success', 'Alterações guardadas.')
              }
            >
              Mostrar sucesso
            </Button>
            <Button
              variant="secondary"
              onClick={(event) =>
                showToast(event, 'info', 'Tem um lembrete para amanhã.')
              }
            >
              Mostrar informação
            </Button>
            <Button
              variant="secondary"
              onClick={(event) =>
                showToast(
                  event,
                  'error',
                  'Não foi possível guardar. Tente novamente.',
                )
              }
            >
              Mostrar erro
            </Button>
          </div>
        </ShowcaseGroup>
      </div>
      <Dialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title="Cancelar consulta?"
      >
        <div className="flex flex-col gap-6">
          <p>Esta ação não se pode desfazer.</p>
          <div>
            <Button variant="danger" onClick={() => setIsDialogOpen(false)}>
              Cancelar consulta
            </Button>
          </div>
        </div>
      </Dialog>
      <Toast
        message={toast?.message ?? null}
        variant={toast?.variant}
        onDismiss={() => setToast(null)}
        returnFocusTo={toast?.trigger}
      />
    </Section>
  )
}
