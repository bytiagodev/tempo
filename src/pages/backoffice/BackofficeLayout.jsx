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
            <li>
              <Link to="/gestao/agenda">Agenda</Link>
            </li>
            <li>
              <Link to="/gestao/pacientes">Pacientes</Link>
            </li>
            <li>
              <Link to="/gestao/horario">Horário</Link>
            </li>
            <li>
              <Link to="/gestao/ausencias">Ausências</Link>
            </li>
            <li>
              <Link to="/gestao/servicos">Serviços</Link>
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
