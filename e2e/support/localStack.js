const localHostnames = ['127.0.0.1', 'localhost']

function requireVariable(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable ${name}`)
  }
  return value
}

function requireLocalUrl(name) {
  const url = requireVariable(name)
  if (!localHostnames.includes(new URL(url).hostname)) {
    throw new Error(
      `${name} must be on ${localHostnames.join(' or ')}: these tests write to the database`,
    )
  }
  return url
}

export function readLocalStack() {
  return {
    apiUrl: requireLocalUrl('VITE_SUPABASE_URL'),
    publishableKey: requireVariable('VITE_SUPABASE_PUBLISHABLE_KEY'),
    databaseUrl: requireLocalUrl('DB_URL'),
  }
}
