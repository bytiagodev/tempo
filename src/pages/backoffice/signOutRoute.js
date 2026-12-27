import { redirect } from 'react-router'
import { patientListMemory } from '@/lib/patientListMemory'
import { signInPath } from '@/lib/returnAddress'
import { savedPatientNotice } from '@/lib/savedPatientNotice'
import { createSignOutAction } from '@/lib/signOutAction'
import { signOutThisDevice } from '@/lib/signOutRequest'

function forgetPatientData() {
  patientListMemory.forgetEverything()
  savedPatientNotice.forget()
}

export const loader = () => redirect(signInPath)
export const action = createSignOutAction(signOutThisDevice, forgetPatientData)
