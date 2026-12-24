export function subtractIntervals(intervals, taken) {
  return intervals.flatMap((interval) => {
    let remaining = [interval]

    for (const busy of taken) {
      remaining = remaining.flatMap((part) => cutOut(part, busy))
    }

    return remaining
  })
}

function cutOut(part, busy) {
  if (busy.end <= part.start || busy.start >= part.end) return [part]

  return [
    { start: part.start, end: busy.start },
    { start: busy.end, end: part.end },
  ].filter((piece) => piece.end > piece.start)
}
