async function loadMatches({ matches }) {
  const matchesToLoad = matches.filter((match) => match.shouldLoad)
  const results = await Promise.all(
    matchesToLoad.map(async (match) => [match.route.id, await match.resolve()]),
  )

  return Object.fromEntries(results)
}

// Without this, middleware runs after every action, even one that asks for no reload: when a change
// fails because the connection dropped, the access check would fail too and replace the page.
export async function loadNeededRoutes({ matches, runClientMiddleware }) {
  const isAnythingNeeded = matches.some((match) => match.shouldLoad)

  return isAnythingNeeded ? runClientMiddleware(loadMatches) : {}
}
