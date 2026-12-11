import { createClient } from '@supabase/supabase-js'

// Publishable key: safe in the client, data is protected by row level security.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://qbhqtkxpqjdqctmqnmza.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_R40GPTxIXrz4D_WFnuVGdQ_OJRi5Eq1'

export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
