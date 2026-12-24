const accessErrorCodes = ['42501', 'PGRST301', 'PGRST303']

export function isAccessError(error) {
  return accessErrorCodes.includes(error.code)
}
