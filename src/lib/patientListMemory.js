const mostRememberedEntries = 20

export function createPatientListMemory() {
  const viewsByHistoryEntry = new Map()

  return {
    forgetEverything: () => viewsByHistoryEntry.clear(),
    recall: (historyEntryKey) => viewsByHistoryEntry.get(historyEntryKey),
    remember(historyEntryKey, view) {
      viewsByHistoryEntry.delete(historyEntryKey)
      viewsByHistoryEntry.set(historyEntryKey, view)

      if (viewsByHistoryEntry.size > mostRememberedEntries) {
        viewsByHistoryEntry.delete(viewsByHistoryEntry.keys().next().value)
      }
    },
  }
}

export const patientListMemory = createPatientListMemory()
