import { classNames } from '@/lib/classNames'
import { figureShapes } from '@/lib/figureShapes'
import {
  jointAngle,
  jointPositions,
  jointSectorPath,
  linkPositions,
} from '@/lib/jointedFigure'

export function JointedFigure({ areaId, onSelect, className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="2 4 320 526"
      className={classNames('overflow-visible fill-ink', className)}
    >
      <TrunkSectors areaId={areaId} />
      <FarLimbs areaId={areaId} />
      <LegSectors areaId={areaId} />
      <Trunk areaId={areaId} onSelect={onSelect} />
      <NearLeg areaId={areaId} onSelect={onSelect} />
      <NearArm areaId={areaId} onSelect={onSelect} />
      <ChosenJoint areaId={areaId} />
    </svg>
  )
}

function TrunkSectors({ areaId }) {
  return (
    <>
      <JointSector joint="back" areaId={areaId} />
      <JointSector joint="hip" areaId={areaId} />
      <UpperTrunk areaId={areaId}>
        <JointSector joint="shoulder" areaId={areaId} />
        <JointSector joint="neck" areaId={areaId} />
      </UpperTrunk>
    </>
  )
}

function LegSectors({ areaId }) {
  return (
    <Turn joint="hip" areaId={areaId}>
      <JointSector joint="knee" areaId={areaId} />
      <Turn joint="knee" areaId={areaId}>
        <JointSector joint="ankle" areaId={areaId} />
      </Turn>
    </Turn>
  )
}

function FarLimbs({ areaId }) {
  return (
    <g className="fill-border">
      <UpperTrunk areaId={areaId}>
        <Arm
          shoulderAngle={jointAngle(areaId, 'farShoulder')}
          elbowAngle={jointAngle(areaId, 'farElbow')}
        />
      </UpperTrunk>
      <Turn joint="hip" angle={jointAngle(areaId, 'farHip')}>
        <Shape name="thigh" />
        <Turn joint="knee" angle={jointAngle(areaId, 'farKnee')}>
          <Shape name="shin" />
          <Turn joint="ankle" angle={jointAngle(areaId, 'farAnkle')}>
            <Shape name="foot" />
          </Turn>
        </Turn>
      </Turn>
    </g>
  )
}

function Trunk({ areaId, onSelect }) {
  return (
    <>
      <TapArea areaId="back" onSelect={onSelect}>
        <Turn joint="back" areaId={areaId}>
          <g transform={translation(linkPositions.chest)}>
            <Shape name="waist" />
          </g>
        </Turn>
      </TapArea>
      <UpperTrunk areaId={areaId}>
        <TapArea areaId="neck" onSelect={onSelect}>
          <Turn joint="neck" areaId={areaId}>
            <Shape name="neck" />
            <Turn joint="head" areaId={areaId}>
              <Shape name="head" />
            </Turn>
          </Turn>
        </TapArea>
        <TapArea areaId="back" onSelect={onSelect}>
          <Shape name="chest" />
        </TapArea>
      </UpperTrunk>
      <TapArea areaId="hip" onSelect={onSelect}>
        <Turn joint="pelvis" areaId={areaId}>
          <Shape name="pelvis" />
        </Turn>
      </TapArea>
    </>
  )
}

function NearLeg({ areaId, onSelect }) {
  return (
    <Turn joint="hip" areaId={areaId}>
      <TapArea areaId="hip" onSelect={onSelect}>
        <Shape name="thigh" />
      </TapArea>
      <Turn joint="knee" areaId={areaId}>
        <TapArea areaId="knee" onSelect={onSelect}>
          <Shape name="shin" />
        </TapArea>
        <Turn joint="ankle" areaId={areaId}>
          <TapArea areaId="ankle" onSelect={onSelect}>
            <Shape name="foot" />
          </TapArea>
        </Turn>
      </Turn>
    </Turn>
  )
}

function NearArm({ areaId, onSelect }) {
  return (
    <g className="fill-ink-muted">
      <UpperTrunk areaId={areaId}>
        <TapArea areaId="shoulder" onSelect={onSelect}>
          <Arm
            shoulderAngle={jointAngle(areaId, 'shoulder')}
            elbowAngle={jointAngle(areaId, 'elbow')}
          />
        </TapArea>
      </UpperTrunk>
    </g>
  )
}

function Arm({ shoulderAngle, elbowAngle }) {
  return (
    <Turn joint="shoulder" angle={shoulderAngle}>
      <Shape name="upperArm" />
      <Turn joint="elbow" angle={elbowAngle}>
        <Shape name="forearm" />
      </Turn>
    </Turn>
  )
}

function UpperTrunk({ areaId, children }) {
  return (
    <Turn joint="back" areaId={areaId}>
      <Turn joint="chest" areaId={areaId}>
        {children}
      </Turn>
    </Turn>
  )
}

function Turn({ joint, areaId, angle = jointAngle(areaId, joint), children }) {
  const position = jointPositions[joint] ?? linkPositions[joint]

  return (
    <g transform={translation(position)}>
      <g className="figure-joint" style={{ transform: `rotate(${angle}deg)` }}>
        {children}
      </g>
    </g>
  )
}

function TapArea({ areaId, onSelect, children }) {
  return (
    <g onClick={() => onSelect(areaId)} className="cursor-pointer">
      {children}
    </g>
  )
}

function Shape({ name }) {
  return <path d={figureShapes[name]} />
}

function JointSector({ joint, areaId }) {
  if (joint !== areaId) return null

  return (
    <path
      transform={translation(jointPositions[joint])}
      d={jointSectorPath(joint)}
      className="fill-accent"
    />
  )
}

function ChosenJoint({ areaId }) {
  const dot = (
    <circle
      transform={translation(jointPositions[areaId])}
      r="7"
      className="pointer-events-none fill-accent"
    />
  )

  if (areaId === 'neck' || areaId === 'shoulder') {
    return <UpperTrunk areaId={areaId}>{dot}</UpperTrunk>
  }
  if (areaId === 'knee') {
    return (
      <Turn joint="hip" areaId={areaId}>
        {dot}
      </Turn>
    )
  }
  if (areaId === 'ankle') {
    return (
      <Turn joint="hip" areaId={areaId}>
        <Turn joint="knee" areaId={areaId}>
          {dot}
        </Turn>
      </Turn>
    )
  }
  return dot
}

function translation([x, y]) {
  return `translate(${x} ${y})`
}
