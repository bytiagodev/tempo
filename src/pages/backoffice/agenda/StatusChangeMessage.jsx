import { statusChangeText } from '@/lib/appointmentStatusOutcome'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

export function StatusChangeMessage({ result }) {
  const text = result && statusChangeText(result)
  const changed = result?.outcome === 'changed'

  return (
    <>
      <p role="status" className="font-bold text-success empty:hidden">
        {changed && text}
      </p>
      <div role="alert" className="empty:hidden">
        {text && !changed && <p className={dangerNoticeClasses}>{text}</p>}
      </div>
    </>
  )
}
