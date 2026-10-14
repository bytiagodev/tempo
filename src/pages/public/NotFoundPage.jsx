import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <h1>Página não encontrada</h1>
      <p>O endereço pode estar errado ou a página pode ter mudado de lugar.</p>
      <Link to="/">Voltar ao início</Link>
    </>
  )
}
