'use client'

import { useEffect } from 'react'

export function CookieCleaner() {
  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !document.cookie) return
      const rawCookies = document.cookie.split(';')

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      let projectRef: string | null = null
      if (supabaseUrl) {
        try {
          projectRef = new URL(supabaseUrl).hostname.split('.')[0] || null
        } catch {
          // Ignore URL parse errors
        }
      }

      rawCookies.forEach((c) => {
        const trimmed = c.trim()
        const eqPos = trimmed.indexOf('=')
        const name = eqPos > -1 ? trimmed.substring(0, eqPos) : trimmed

        if (name.startsWith('sb-')) {
          if (projectRef && !name.startsWith(`sb-${projectRef}-`)) {
            const domainStr = typeof window !== 'undefined' ? window.location.hostname : ''
            if (domainStr) {
              document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domainStr}`
            }
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
          }
        }
      })
    } catch {
      // Ignore errors
    }
  }, [])

  return null
}
