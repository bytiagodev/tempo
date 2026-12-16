export const jointPositions = {
  back: [139, 224],
  neck: [-7, -72],
  shoulder: [-5, -54],
  hip: [136, 264],
  knee: [2, 120],
  ankle: [-5, 108],
}

export const linkPositions = {
  pelvis: jointPositions.back,
  chest: [-3, -44],
  head: [9, -27],
  elbow: [0, 80],
}

const restAngles = {
  shoulder: 6,
  elbow: -18,
  hip: -3,
  knee: 4,
  ankle: -1,
  farShoulder: -2,
  farElbow: -8,
  farHip: 7,
  farKnee: 4,
  farAnkle: -11,
}

const turnsByArea = {
  neck: { neck: 26, head: 20 },
  shoulder: { shoulder: -120, elbow: 10 },
  back: {
    pelvis: 6,
    back: 27,
    chest: 25,
    neck: 8,
    head: 8,
    shoulder: -64,
    elbow: 10,
    farShoulder: -68,
  },
  hip: { hip: -77, knee: 80, ankle: 5, shoulder: 22, elbow: -22 },
  knee: {
    hip: -2,
    knee: 88,
    ankle: 11,
    farHip: -9,
    farKnee: -1,
    farAnkle: 10,
  },
  ankle: { hip: -16, knee: -3, ankle: -15 },
}

const sectors = {
  neck: { radius: 100, startAngle: -76, turn: 46 },
  shoulder: { radius: 104, startAngle: 90, turn: -114 },
  back: { radius: 150, startAngle: -90, turn: 56 },
  hip: { radius: 104, startAngle: 90, turn: -80 },
  knee: { radius: 84, startAngle: 90, turn: 92 },
  ankle: { radius: 88, startAngle: 22, turn: -56 },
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

export function jointAngle(areaId, joint) {
  return (restAngles[joint] ?? 0) + jointTurn(areaId, joint)
}

export function sectorPath({ radius, startAngle, turn }) {
  const sweepFlag = turn > 0 ? 1 : 0
  const largeArcFlag = Math.abs(turn) > 180 ? 1 : 0
  const start = pointOnCircle(radius, startAngle)
  const end = pointOnCircle(radius, startAngle + turn)

  return `M0 0L${start}A${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end}Z`
}

export function jointSectorPath(joint) {
  return sectorPath(sectors[joint])
}
