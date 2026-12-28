import { useState } from 'react'
import { useFetcher, useRevalidator } from 'react-router'
import { serviceSavePath } from '@/lib/serviceAction'
import {
  parsePrice,
  priceError,
  toServiceDraft,
  toServiceValues,
} from '@/lib/serviceForm'

export function useServiceForm(service) {
  const fetcher = useFetcher()
  const revalidator = useRevalidator()
  const [edit, setEdit] = useState(null)
  const [showsErrors, setShowsErrors] = useState(false)
  const [dismissedResult, setDismissedResult] = useState()
  const [settledResult, setSettledResult] = useState()
  const result = fetcher.data
  const isSending = fetcher.state !== 'idle'
  const draft = edit?.draft ?? toServiceDraft(service)

  if (!isSending && result?.outcome === 'saved' && result !== settledResult) {
    setSettledResult(result)
    setEdit(null)
    setShowsErrors(false)
  }

  function change(changedFields) {
    setDismissedResult(result)
    setEdit({
      seenValues: edit?.seenValues ?? toServiceValues(service),
      draft: { ...draft, ...changedFields },
    })
  }

  function save() {
    if (isSending) return true
    if (priceError(draft.price)) {
      setShowsErrors(true)
      return false
    }

    fetcher.submit(
      {
        serviceId: service.id,
        knownValues: edit?.seenValues ?? toServiceValues(service),
        newValues: {
          priceCents: parsePrice(draft.price),
          durationMinutes: draft.durationMinutes,
          isActive: draft.isActive,
        },
      },
      {
        method: 'post',
        action: serviceSavePath,
        encType: 'application/json',
      },
    )
    return true
  }

  function showCurrentValues() {
    setDismissedResult(result)
    setEdit(null)
    setShowsErrors(false)
    revalidator.revalidate()
  }

  return {
    draft,
    change,
    save,
    showCurrentValues,
    isSending,
    priceError: showsErrors ? priceError(draft.price) : undefined,
    result: isSending || result === dismissedResult ? undefined : result,
  }
}
