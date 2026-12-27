export function createSavedPatientNotice() {
  let notice = null

  return {
    announce(patientId, kind) {
      notice = { patientId, kind }
    },
    kindFor: (patientId) =>
      notice?.patientId === patientId ? notice.kind : undefined,
    forget() {
      notice = null
    },
  }
}

export const savedPatientNotice = createSavedPatientNotice()
