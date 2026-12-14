import type { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { toHebrewError } from '../lib/errors'
import { supabase } from '../lib/supabase'

/**
 * Coach sign-in state. Email + password only; there is deliberately no signUp
 * (public sign-up is also disabled in Supabase). Hiding the editing controls is only
 * cosmetic: the database's Row Level Security decides who may write.
 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  /** Returns null on success, or a Hebrew error message. */
  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      return error ? toHebrewError(error) : null
    } catch (e) {
      return toHebrewError(e)
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
  }, [])

  return { user, signIn, signOut }
}
