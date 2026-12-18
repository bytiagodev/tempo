import { useEffect } from 'react'
import { useRevalidator } from 'react-router'

export const refreshIntervalMilliseconds = 5 * 60 * 1000

export function useRevalidateWhileOpen() {
  const { revalidate } = useRevalidator()

  useEffect(() => {
    function revalidateWhenVisible() {
      if (document.visibilityState === 'visible') revalidate()
    }

    const intervalId = setInterval(
      revalidateWhenVisible,
      refreshIntervalMilliseconds,
    )
    document.addEventListener('visibilitychange', revalidateWhenVisible)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', revalidateWhenVisible)
    }
  }, [revalidate])
}
