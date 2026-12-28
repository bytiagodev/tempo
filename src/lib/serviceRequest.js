import { readServiceOutcome } from '@/lib/serviceOutcome'
import { supabase } from '@/lib/supabase'

export async function saveService({ serviceId, knownValues, newValues }) {
  try {
    const reply = await supabase.rpc('save_service', {
      target_service_id: serviceId,
      known_price_cents: knownValues.priceCents,
      known_duration_minutes: knownValues.durationMinutes,
      known_active: knownValues.isActive,
      new_price_cents: newValues.priceCents,
      new_duration_minutes: newValues.durationMinutes,
      new_active: newValues.isActive,
    })

    return readServiceOutcome(reply)
  } catch {
    return { outcome: 'failed' }
  }
}
