import { useId } from 'react'
import { classNames } from '@/lib/classNames'

const fixedBarPath = 'M8 34H47V46H8A6 6 0 0 1 8 34Z'
const armPath = 'M8 34H48V46H8A6 6 0 0 1 8 34Z'
const pivotPath = 'M5.4 40a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z'
const gapBetweenBars = 2.2

export function Hinge({ opensOnLoad = false, className }) {
  const gapMaskId = useId()
  const armClasses = classNames(
    'hinge-arm',
    opensOnLoad && 'motion-safe:animate-hinge-open',
  )

  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <mask
        id={gapMaskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="48"
        height="48"
      >
        <path d="M0 0H48V48H0Z" fill="white" />
        <path
          d={armPath}
          fill="black"
          stroke="black"
          strokeWidth={gapBetweenBars * 2}
          className={armClasses}
        />
      </mask>
      <path d={fixedBarPath} fill="currentColor" mask={`url(#${gapMaskId})`} />
      <path
        d={armPath + pivotPath}
        fill="currentColor"
        fillRule="evenodd"
        className={armClasses}
      />
    </svg>
  )
}
