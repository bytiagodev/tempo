import { useEffect, useState } from 'react'

export function usePromiseValue(promise, initialValue) {
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    let isCurrent = true

    promise.then((settledValue) => {
      if (isCurrent) setValue(settledValue)
    })

    return () => {
      isCurrent = false
    }
  }, [promise])

  return value
}
