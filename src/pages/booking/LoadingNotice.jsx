import { useNavigation } from 'react-router'

export function LoadingNotice() {
  const isLoading = useNavigation().state === 'loading'

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex justify-center px-gutter"
    >
      {isLoading && (
        <p className="rounded-pill border border-border-strong bg-surface px-4 py-2 font-bold shadow-overlay transition-opacity delay-300 starting:opacity-0">
          A carregar.
        </p>
      )}
    </div>
  )
}
