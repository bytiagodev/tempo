export const backofficePath = '/gestao'
export const signInPath = '/gestao/entrar'
export const returnQueryName = 'volta'

const unusedOrigin = 'https://return-address.invalid'

function hasForbiddenCharacter(value) {
  return [...value].some((character) => {
    const code = character.charCodeAt(0)
    return character === '\\' || code <= 0x1f || code === 0x7f
  })
}

function isInsideBackoffice(pathname) {
  return (
    pathname === backofficePath || pathname.startsWith(`${backofficePath}/`)
  )
}

function isSignInPage(pathname) {
  return pathname.replace(/\/+$/, '').toLowerCase() === signInPath
}

function parseInternalAddress(value) {
  if (typeof value !== 'string') return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  if (hasForbiddenCharacter(value)) return null

  try {
    const address = new URL(value, unusedOrigin)
    return address.origin === unusedOrigin ? address : null
  } catch {
    return null
  }
}

export function readReturnAddress(value) {
  const address = parseInternalAddress(value)

  if (!address) return backofficePath
  if (!isInsideBackoffice(address.pathname)) return backofficePath
  if (isSignInPage(address.pathname)) return backofficePath

  return address.pathname + address.search
}

export function signInAddressFor(requestUrl) {
  const { pathname, search } = new URL(requestUrl)
  const returnAddress = readReturnAddress(pathname + search)

  if (returnAddress === backofficePath) return signInPath

  const query = new URLSearchParams({ [returnQueryName]: returnAddress })
  return `${signInPath}?${query}`
}
