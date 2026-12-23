const timeRange = /(\d{2}:\d{2}–\d{2}:\d{2})/

function keepTimeRangesWhole(line) {
  return line.split(timeRange).map((part, index) =>
    timeRange.test(part) ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export function SummaryLines({ lines }) {
  return lines.map((line, index) => (
    <p
      key={index}
      className="text-small wrap-anywhere text-ink-muted tabular-nums"
    >
      {keepTimeRangesWhole(line)}
    </p>
  ))
}
