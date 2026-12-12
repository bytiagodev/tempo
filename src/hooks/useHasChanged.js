import { useState } from 'react'

export function useHasChanged(value) {
  const [initialValue] = useState(value)
  const [hasChanged, setHasChanged] = useState(false)

  if (!hasChanged && value !== initialValue) setHasChanged(true)

  return hasChanged
}
