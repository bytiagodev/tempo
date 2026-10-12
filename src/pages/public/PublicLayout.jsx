import { Link, Outlet } from 'react-router'

export function PublicLayout() {
  return (
    <>
      <header>
        <nav>
          <Link to="/">Início</Link>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}
