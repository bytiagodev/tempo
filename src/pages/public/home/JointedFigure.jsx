import { classNames } from '@/lib/classNames'
import { jointPositions, jointSectorPath, jointTurn } from '@/lib/jointedFigure'

export function JointedFigure({ areaId, onSelect, className }) {
  function jointProps(joint) {
    return { joint, areaId, onSelect }
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="24 24 316 506"
      className={classNames('overflow-visible', className)}
    >
      <JointSector joint="hip" areaId={areaId} />
      <FarLeg />
      <Joint {...jointProps('hip')}>
        <Bar length={112} width={46} />
        <JointSector joint="knee" areaId={areaId} />
        <Joint {...jointProps('knee')}>
          <Bar length={106} width={38} />
          <JointSector joint="ankle" areaId={areaId} />
          <Joint {...jointProps('ankle')}>
            <g transform="rotate(-90)">
              <Bar length={56} width={28} />
            </g>
            <Pivot isChosen={areaId === 'ankle'} />
          </Joint>
          <Pivot isChosen={areaId === 'knee'} />
        </Joint>
      </Joint>
      <Pelvis isChosen={areaId === 'hip'} onSelect={onSelect} />
      <JointSector joint="back" areaId={areaId} />
      <Joint {...jointProps('back')}>
        <JointSector joint="shoulder" areaId={areaId} />
        <JointSector joint="neck" areaId={areaId} />
        <Bar length={-118} width={70} />
        <Pivot isChosen={areaId === 'back'} />
        <Joint {...jointProps('neck')}>
          <Bar length={-40} width={30} />
          <circle cx="8" cy="-54" r="34" className={barClasses} />
          <Pivot isChosen={areaId === 'neck'} />
        </Joint>
        <Joint {...jointProps('shoulder')}>
          <Bar length={88} width={30} />
          <g transform="translate(0 88) rotate(-32)">
            <Bar length={78} width={26} />
          </g>
          <Pivot isChosen={areaId === 'shoulder'} />
        </Joint>
      </Joint>
    </svg>
  )
}

const barClasses = 'fill-ink stroke-surface'

function Joint({ joint, areaId, onSelect, children }) {
  const [x, y] = jointPositions[joint]

  function selectArea(event) {
    event.stopPropagation()
    onSelect(joint)
  }

  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        onClick={selectArea}
        className="figure-joint cursor-pointer"
        style={{ transform: `rotate(${jointTurn(areaId, joint)}deg)` }}
      >
        {children}
      </g>
    </g>
  )
}

function JointSector({ joint, areaId }) {
  if (joint !== areaId) return null

  const [x, y] = jointPositions[joint]

  return (
    <path
      transform={`translate(${x} ${y})`}
      d={jointSectorPath(joint)}
      className="fill-accent"
    />
  )
}

function Pelvis({ isChosen, onSelect }) {
  const [x, y] = jointPositions.hip

  return (
    <g
      transform={`translate(${x} ${y})`}
      onClick={() => onSelect('hip')}
      className="cursor-pointer"
    >
      <Bar length={-54} width={70} />
      <Pivot isChosen={isChosen} />
    </g>
  )
}

function Bar({ length, width, className = barClasses }) {
  const half = width / 2
  const sweepFlag = length > 0 ? 1 : 0

  return (
    <path
      d={`M${-half} 0A${half} ${half} 0 0 ${sweepFlag} ${half} 0V${length}H${-half}Z`}
      strokeWidth="5"
      paintOrder="stroke"
      className={className}
    />
  )
}

function Pivot({ isChosen }) {
  return (
    <circle r="7.5" className={isChosen ? 'fill-accent' : 'fill-surface'} />
  )
}

function FarLeg() {
  const [x, y] = jointPositions.hip
  const farClasses = 'fill-border stroke-surface'

  return (
    <g transform={`translate(${x} ${y})`}>
      <Bar length={112} width={44} className={farClasses} />
      <g transform="translate(0 112)">
        <Bar length={106} width={36} className={farClasses} />
        <g transform="translate(0 106) rotate(-90)">
          <Bar length={54} width={28} className={farClasses} />
        </g>
      </g>
    </g>
  )
}
