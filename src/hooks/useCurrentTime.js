import { useEffect, useState } from 'react'

const tickMilliseconds = 15 * 1000

export function useCurrentTime() {
  const [currentTime, setCurrentTime] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = setInterval(
      () => setCurrentTime(Date.now()),
      tickMilliseconds,
    )

    return () => clearInterval(intervalId)
  }, [])

  return currentTime
}
