import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, APP_ID } from './lib/supabase.js'

// Profile and training history live in localStorage (works offline, always),
// and are mirrored to Supabase when an (anonymous) account could be opened.
const Ctx = createContext(null)
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v))

export const LEVELS = [
  { id: 'licence', label: 'طور ليسانس', en: 'Licence Degree' },
  { id: 'master', label: 'طور ماستر', en: 'Master Degree' },
  { id: 'psychologist', label: 'أخصائي نفسي', en: 'Psychologist' },
]

// Landing page live demo: ?embed=1 opens with a guest profile that is never saved.
const EMBED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('embed')
const GUEST = { name: 'زائر', email: '', level: 'master', guest: true }

export function AppProvider({ children }) {
  const [profile, setProfile] = useState(() => (EMBED ? GUEST : read('cs:profile', null)))
  const [sessions, setSessions] = useState(() => read('cs:sessions', []))
  const [userId, setUserId] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => { if (!EMBED) write('cs:profile', profile) }, [profile])
  useEffect(() => { if (!EMBED) write('cs:sessions', sessions) }, [sessions])

  useEffect(() => {
    let live = true
    supabase.auth.getSession().then(({ data }) => { if (live) setUserId(data.session?.user?.id ?? null) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUserId(s?.user?.id ?? null))
    return () => { live = false; sub.subscription.unsubscribe() }
  }, [])

  const notify = useCallback((text, tone = 'info') => {
    setToast({ text, tone, id: Date.now() })
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 3200)
  }, [])

  const syncProfile = useCallback(async (p, uid) => {
    if (!uid) return
    const { error } = await supabase.from('profiles').update({ full_name: p.name, email: p.email || null, level: p.level || null }).eq('id', uid)
    if (error) console.warn('profile sync', error.message)
  }, [])

  const register = useCallback(async (name, email) => {
    const p = { name: name.trim(), email: email.trim(), level: null, createdAt: new Date().toISOString() }
    setProfile(p)
    let uid = userId
    if (!uid) {
      const { data, error } = await supabase.auth.signInAnonymously({ options: { data: { full_name: p.name, app: APP_ID } } })
      if (error) console.warn('anonymous sign-in unavailable, local mode:', error.message)
      uid = data?.user?.id ?? null
      setUserId(uid)
    }
    await syncProfile(p, uid)
    return p
  }, [userId, syncProfile])

  const updateProfile = useCallback(async (patch) => {
    const p = { ...profile, ...patch }
    setProfile(p)
    await syncProfile(p, userId)
  }, [profile, userId, syncProfile])

  // s = { kind, caseId, title, score, answers, feedback, durationS }
  const saveSession = useCallback(async (s) => {
    const row = { ...s, id: crypto.randomUUID(), at: new Date().toISOString(), synced: false }
    if (userId && !EMBED) {
      const { error } = await supabase.from('sessions').insert({
        user_id: userId, case_id: s.caseId, kind: s.kind, score: s.score,
        answers: s.answers || {}, feedback: s.feedback || {}, duration_s: s.durationS || 0, completed_at: row.at,
      })
      row.synced = !error
      if (error) console.warn('session sync', error.message)
    }
    setSessions((list) => [row, ...list].slice(0, 200))
    return row
  }, [userId])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {})
    localStorage.removeItem('cs:profile')
    localStorage.removeItem('cs:sessions')
    sessionStorage.clear()
    setProfile(null)
    setSessions([])
  }, [])

  const value = useMemo(() => ({ profile, sessions, userId, register, updateProfile, saveSession, signOut, toast, notify }),
    [profile, sessions, userId, register, updateProfile, saveSession, signOut, toast, notify])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)

// Per-flow draft (survives reloads in the same tab).
export function useDraft(key, initial) {
  const [v, setV] = useState(() => { try { return JSON.parse(sessionStorage.getItem(key)) ?? initial } catch { return initial } })
  useEffect(() => { sessionStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}
