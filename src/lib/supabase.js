import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

// Listens from the moment the client exists: PASSWORD_RECOVERY can fire before React subscribes.
export const recovery = { pending: false }
supabase.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') recovery.pending = true
  if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') recovery.pending = false
})
