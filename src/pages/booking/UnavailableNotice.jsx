import { unavailableChoiceMessages } from '@/lib/bookingMessages'

export function UnavailableNotice({ id, unavailableChoice }) {
  return (
    <p
      id={id}
      className="mt-4 border border-warning bg-warning-tint p-4 font-bold text-warning"
    >
      {unavailableChoiceMessages[unavailableChoice]}
    </p>
  )
}
