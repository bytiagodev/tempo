import { useFetcher } from 'react-router'

export function useSignIn() {
  const fetcher = useFetcher()
  const isSending = fetcher.state !== 'idle'

  function send(fields) {
    if (isSending) return

    fetcher.submit(fields, { method: 'post' })
  }

  return {
    send,
    isSending,
    sendingProfile: fetcher.formData?.get('profile') ?? null,
    outcome: isSending ? undefined : fetcher.data?.outcome,
  }
}
