import { createClient } from '@supabase/supabase-js'

// Publishable key: safe in the client, data is protected by row level security.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://qbhqtkxpqjdqctmqnmza.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_R40GPTxIXrz4D_WFnuVGdQ_OJRi5Eq1'

// المشروع موحّد ويستضيف عدة تطبيقات: كل بيانات هذا التطبيق في schema خاصة به فقط.
export const APP_ID = 'clinic_space'

export const supabase = createClient(url, key, {
  db: { schema: APP_ID },
  // يبقى مفتاح الجلسة الافتراضي هنا (المشروع المضيف) حتى لا يفقد المستخدمون الحاليون جلساتهم.
  auth: { persistSession: true, autoRefreshToken: true },
})
