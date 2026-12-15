import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

function focusPageHeading(main) {
  const heading = main.querySelector('h1')
  const target = heading ?? main

  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

export function useFocusOnPageChange(mainRef) {
  const { pathname } = useLocation()
  const shownPathnameRef = useRef(pathname)

  useEffect(() => {
    if (shownPathnameRef.current === pathname) return

    shownPathnameRef.current = pathname
    const main = mainRef.current
    if (!main || main.contains(document.activeElement)) return

    focusPageHeading(main)
  }, [pathname, mainRef])
}
