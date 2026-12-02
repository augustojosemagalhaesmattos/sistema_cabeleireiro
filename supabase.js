import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = 'https://ucammhkelvokjafztqgp.supabase.co' 
const SUPABASE_KEY = 'sb_publishable_GdnYNsyY_Yp53bv0VTxtIA_J9tK45U3'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)