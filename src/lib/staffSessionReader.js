import { isStaffRole } from '@/lib/backofficeAccess'

const signedOut = { status: 'signed_out' }
const notStaff = { status: 'no_staff' }

function meansSignedOut(error) {
  if (error.name === 'AuthSessionMissingError') return true

  const { status } = error
  return (
    typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    status !== 429
  )
}

async function readUser(client) {
  const { data, error } = await client.auth.getUser()

  if (error) {
    if (meansSignedOut(error)) return null
    throw error
  }

  return data.user
}

async function readStaffRow(client, userId) {
  const { data, error } = await client
    .from('staff')
    .select('full_name, role')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error

  return data
}

export function createStaffSessionReader(client) {
  return async function readStaffSession() {
    const user = await readUser(client)
    if (!user) return signedOut

    const row = await readStaffRow(client, user.id)
    if (!row || !isStaffRole(row.role)) return notStaff

    return {
      status: 'staff',
      staff: { id: user.id, fullName: row.full_name, role: row.role },
    }
  }
}
