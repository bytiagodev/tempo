import { unavailableChoiceMessages } from '@/lib/bookingMessages'

export function UnavailableNotice({ id, unavailableChoice }) {
  return (
    <p
      id={id}
      className="mb-4 rounded-card border border-warning bg-warning-tint p-4 font-bold text-warning"
    >
      {unavailableChoiceMessages[unavailableChoice]}
    </p>
  )
}
