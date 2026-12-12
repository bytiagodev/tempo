import { useEffect, useRef } from 'react'

export function useFocusOnStepChange({ shownView, focusesOnLoad }) {
  const headingRef = useRef(null)
  const focusedViewRef = useRef(focusesOnLoad ? null : shownView)

  useEffect(() => {
    if (focusedViewRef.current === shownView) return

    focusedViewRef.current = shownView
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [shownView])

  return headingRef
}
