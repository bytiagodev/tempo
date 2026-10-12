import { Link, Outlet } from 'react-router'

export function BackofficeLayout() {
  return (
    <>
      <header>
        <nav>
          <ul className="flex gap-4 p-4">
            <li>
              <Link to="/gestao">Painel</Link>
            </li>
          </ul>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}
