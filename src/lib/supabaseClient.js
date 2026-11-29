import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://xdnjgoczxfzwafpfaqch.supabase.co'
const supabasePublishableKey = 'sb_publishable_9lO5qDdOmGRnBcg1cameKw_Q9NwlDe8'

export const supabase = createClient(supabaseUrl, supabasePublishableKey)
