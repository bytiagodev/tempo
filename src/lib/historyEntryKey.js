export function giveCurrentHistoryEntryAKey(
  browserHistory = window.history,
  createKey = () => crypto.randomUUID(),
) {
  if (browserHistory.state?.key) return

  browserHistory.replaceState({ ...browserHistory.state, key: createKey() }, '')
}
