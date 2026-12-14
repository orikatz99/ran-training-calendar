import { createClient } from '@supabase/supabase-js'

// Only the public project URL and anon/publishable key belong here. They are inlined
// into the browser bundle, and Row Level Security protects the data.
// Never use the service_role / secret key in this app.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local, ' +
      'fill in the values, and restart the dev server.',
  )
}

/** True for new-style secret keys and for legacy JWT keys whose role is service_role. */
function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  const parts = key.split('.')
  if (parts.length !== 3) return false
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload?.role === 'service_role'
  } catch {
    return false
  }
}

if (isSecretKey(anonKey)) {
  throw new Error(
    'VITE_SUPABASE_ANON_KEY looks like a secret/service_role key. Use the anon or publishable key.',
  )
}

export const supabase = createClient(url, anonKey)
