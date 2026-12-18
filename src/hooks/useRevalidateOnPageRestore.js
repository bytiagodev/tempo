import { useEffect } from 'react'
import { useRevalidator } from 'react-router'

export function useRevalidateOnPageRestore() {
  const { revalidate } = useRevalidator()

  useEffect(() => {
    function revalidateWhenRestored(event) {
      if (event.persisted) revalidate()
    }

    window.addEventListener('pageshow', revalidateWhenRestored)
    return () => window.removeEventListener('pageshow', revalidateWhenRestored)
  }, [revalidate])
}
