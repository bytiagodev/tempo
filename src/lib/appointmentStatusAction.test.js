import { describe, expect, it, vi } from 'vitest'
import {
  appointmentStatusPath,
  createAppointmentStatusAction,
} from '@/lib/appointmentStatusAction'

const change = {
  appointmentId: 'a',
  expectedStatus: 'confirmada',
  newStatus: 'concluida',
}

function submit(changeStatus) {
  const request = new Request('http://localhost/', {
    method: 'POST',
    body: JSON.stringify(change),
  })

  return createAppointmentStatusAction(changeStatus)({ request })
}

describe('createAppointmentStatusAction', () => {
  it('sends the change and reports what happened to which appointment', async () => {
    const changeStatus = vi.fn(async () => 'changed')

    expect(await submit(changeStatus)).toEqual({
      ...change,
      outcome: 'changed',
    })
    expect(changeStatus).toHaveBeenCalledWith(change)
  })

  it('reports a refusal without an error status, so the agenda loads again', async () => {
    expect(await submit(async () => 'status_changed')).toEqual({
      ...change,
      outcome: 'status_changed',
    })
  })

  it('reports a failure with an error status', async () => {
    const response = await submit(async () => 'failed')

    expect(response.data).toEqual({ ...change, outcome: 'failed' })
    expect(response.init.status).toBe(503)
  })

  it('lives outside the guarded part of the backoffice', () => {
    expect(appointmentStatusPath).toBe('/gestao/consulta/estado')
  })
})
