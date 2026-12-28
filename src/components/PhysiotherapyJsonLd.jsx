import { useOpeningHours } from '@/hooks/useOpeningHours'
import { buildPhysiotherapyJsonLd } from '@/lib/structuredData'

export function PhysiotherapyJsonLd() {
  const { groups } = useOpeningHours()

  return (
    <script type="application/ld+json">
      {JSON.stringify(buildPhysiotherapyJsonLd(groups))}
    </script>
  )
}
