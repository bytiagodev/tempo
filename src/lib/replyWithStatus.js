import { data } from 'react-router'

export function replyWithStatus(report) {
  return report.outcome === 'failed' ? data(report, { status: 503 }) : report
}
