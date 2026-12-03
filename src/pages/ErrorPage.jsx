import { DemoBar } from '@/components/DemoBar'

export function ErrorPage() {
  return (
    <>
      <DemoBar />
      <main>
        <h1>Algo correu mal</h1>
        <p>Recarregue a página. Se o problema continuar, tente mais tarde.</p>
        <a href="/">Voltar ao início</a>
      </main>
    </>
  )
}
