import { useEffect, useRef } from 'react'

export function useFocusOnStepChange(step) {
  const headingRef = useRef(null)
  const shownStepRef = useRef(step)

  useEffect(() => {
    if (shownStepRef.current === step) return

    shownStepRef.current = step
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])

  return headingRef
}
