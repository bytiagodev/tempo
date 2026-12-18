import { supabase } from '@/lib/supabase'
import { createStaffSessionReader } from '@/lib/staffSessionReader'

export const readStaffSession = createStaffSessionReader(supabase)
