import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'

export function useMobileMenu(fullNavigationQuery) {
  const { key: locationKey } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [renderedLocationKey, setRenderedLocationKey] = useState(locationKey)

  if (renderedLocationKey !== locationKey) {
    setRenderedLocationKey(locationKey)
    setIsOpen(false)
  }

  useEffect(() => {
    const fullNavigation = window.matchMedia(fullNavigationQuery)

    function closeWhenFullNavigationShows(event) {
      if (event.matches) setIsOpen(false)
    }

    fullNavigation.addEventListener('change', closeWhenFullNavigationShows)
    return () =>
      fullNavigation.removeEventListener('change', closeWhenFullNavigationShows)
  }, [fullNavigationQuery])

  return {
    isOpen,
    openMenu: () => setIsOpen(true),
    closeMenu: () => setIsOpen(false),
  }
}
