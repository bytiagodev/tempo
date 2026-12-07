export function SkipLink({ targetId }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only rounded-control bg-surface text-body-ui font-bold text-primary underline shadow-overlay focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:px-4 focus:py-3"
    >
      Saltar para o conteúdo
    </a>
  )
}
