import { useId } from 'react'
import { classNames } from '@/lib/classNames'

const thighPath = 'M0-6L26-8.5V8.5L0 6A6 6 0 0 1 0-6Z'
const shinPath = 'M0-6L23-3.4V3.4L0 6A6 6 0 0 1 0-6Z'
const footPath = 'M-3.4-3.4H13.6A3.4 3.4 0 0 1 13.6 3.4H-3.4Z'
const gapAtKnee = 1.3

export function LegMark({ opensOnLoad = false, className }) {
  const gapMaskId = useId()
  const shinClasses = classNames(
    'leg-shin',
    opensOnLoad && 'motion-safe:animate-knee-open',
  )

  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <g transform="translate(26 19)" fill="currentColor">
        <mask
          id={gapMaskId}
          maskUnits="userSpaceOnUse"
          x="-26"
          y="-19"
          width="48"
          height="48"
        >
          <path d="M-26-19H22V29H-26Z" fill="white" />
          <g className={shinClasses}>
            <path
              d={shinPath}
              transform="rotate(75)"
              fill="black"
              stroke="black"
              strokeWidth={gapAtKnee * 2}
            />
          </g>
        </mask>
        <g mask={`url(#${gapMaskId})`}>
          <path d={thighPath} transform="rotate(-155)" />
        </g>
        <g className={shinClasses}>
          <g transform="rotate(75)">
            <path d={shinPath} />
            <path d={footPath} transform="translate(23 0) rotate(-87)" />
          </g>
        </g>
      </g>
    </svg>
  )
}
