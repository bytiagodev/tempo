export const jointPositions = {
  back: [140, 236],
  neck: [0, -124],
  shoulder: [0, -78],
  hip: [140, 290],
  knee: [0, 112],
  ankle: [0, 106],
}

const restAngles = {
  back: -90,
  neck: -90,
  shoulder: 90,
  hip: 90,
  knee: 90,
  ankle: 0,
}

const sectorRadii = {
  back: 190,
  neck: 92,
  shoulder: 113,
  hip: 200,
  knee: 132,
  ankle: 84,
}

const turnsByArea = {
  back: { back: 55, shoulder: -55 },
  neck: { neck: 38 },
  shoulder: { shoulder: -130 },
  hip: { hip: -60 },
  knee: { hip: -28, knee: 82 },
  ankle: { hip: -28, ankle: -34 },
}

function pointOnCircle(radius, angle) {
  const radians = (angle * Math.PI) / 180

  return [radius * Math.cos(radians), radius * Math.sin(radians)]
    .map((coordinate) => coordinate.toFixed(2))
    .join(' ')
}

export function jointTurn(areaId, joint) {
  return turnsByArea[areaId][joint] ?? 0
}

export function sectorPath({ radius, startAngle, turn }) {
  const sweepFlag = turn > 0 ? 1 : 0
  const largeArcFlag = Math.abs(turn) > 180 ? 1 : 0
  const start = pointOnCircle(radius, startAngle)
  const end = pointOnCircle(radius, startAngle + turn)

  return `M0 0L${start}A${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end}Z`
}

export function jointSectorPath(joint) {
  return sectorPath({
    radius: sectorRadii[joint],
    startAngle: restAngles[joint],
    turn: jointTurn(joint, joint),
  })
}
