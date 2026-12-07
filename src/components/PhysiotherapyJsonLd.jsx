import { buildPhysiotherapyJsonLd } from '@/lib/structuredData'

export function PhysiotherapyJsonLd() {
  return (
    <script type="application/ld+json">
      {JSON.stringify(buildPhysiotherapyJsonLd())}
    </script>
  )
}
