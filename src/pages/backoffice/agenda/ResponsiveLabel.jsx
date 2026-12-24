const breakpoints = {
  md: { short: 'md:hidden', full: 'max-md:hidden' },
  xl: { short: 'xl:hidden', full: 'max-xl:hidden' },
}

export function ResponsiveLabel({ full, short, fullFrom }) {
  return (
    <>
      <span className={breakpoints[fullFrom].short}>{short}</span>
      <span className={breakpoints[fullFrom].full}>{full}</span>
    </>
  )
}
