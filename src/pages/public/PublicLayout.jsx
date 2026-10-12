import { Link, Outlet } from 'react-router'

export function PublicLayout() {
  return (
    <>
      <header>
        <nav>
          <ul className="flex gap-4 p-4">
            <li>
              <Link to="/">Início</Link>
            </li>
            <li>
              <Link to="/lesoes-desportivas">Lesões Desportivas</Link>
            </li>
            <li>
              <Link to="/dor-cronica">Dor Crónica</Link>
            </li>
            <li>
              <Link to="/a-joana">A Joana</Link>
            </li>
            <li>
              <Link to="/precos-e-contactos">Preços e Contactos</Link>
            </li>
            <li>
              <Link to="/marcar">Marcar</Link>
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
