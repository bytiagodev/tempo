import { createContext, data, redirect } from 'react-router'
import { canOpenPage } from '@/lib/backofficeAccess'
import { backofficePath, signInAddressFor } from '@/lib/returnAddress'

export const staffContext = createContext(null)

export const refusalReasons = {
  notStaff: 'not_staff',
  adminOnly: 'admin_only',
  checkFailed: 'check_failed',
}

function refuse(reason, status, details) {
  return data({ reason, ...details }, { status })
}

async function readSessionOrRefuse(readStaffSession) {
  try {
    return await readStaffSession()
  } catch {
    throw refuse(refusalReasons.checkFailed, 503)
  }
}

export function createBackofficeGuard(readStaffSession) {
  return async function backofficeGuard({ request, context }) {
    const session = await readSessionOrRefuse(readStaffSession)

    if (session.status === 'signed_out') {
      throw redirect(signInAddressFor(request.url))
    }
    if (session.status !== 'staff') {
      throw refuse(refusalReasons.notStaff, 403)
    }

    context.set(staffContext, session.staff)
  }
}

export function requirePageAccess(page) {
  return function pageAccessGuard({ context }) {
    const staff = context.get(staffContext)

    if (!canOpenPage(staff.role, page)) {
      throw refuse(refusalReasons.adminOnly, 403, { staff })
    }
  }
}

export function loadStaff({ context }) {
  return { staff: context.get(staffContext) }
}

export function createSignedInRedirect(readStaffSession) {
  return async function redirectSignedInStaff() {
    try {
      const session = await readStaffSession()
      if (session.status === 'staff') return redirect(backofficePath)
    } catch {
      return null
    }

    return null
  }
}
