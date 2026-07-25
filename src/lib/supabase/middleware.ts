import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function getSupabaseProjectRef(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url) return null
  try {
    const hostname = new URL(url).hostname
    return hostname.split('.')[0] || null
  } catch {
    return null
  }
}

/**
 * Estimate the total size of all cookies in a request (name=value; pairs).
 * Vercel edge has a ~16KB header limit; cookies > ~12KB are risky.
 */
function estimateCookieHeaderSize(request: NextRequest): number {
  let size = 0
  request.cookies.getAll().forEach((c) => {
    // "name=value; " is the rough wire format contribution
    size += c.name.length + c.value.length + 3
  })
  return size
}

export async function updateSession(request: NextRequest) {
  const projectRef = getSupabaseProjectRef()

  // -------------------------------------------------------------------
  // 1. Pre-prune: Delete ALL cookies from other Supabase project refs,
  //    and also delete any obviously orphaned/duplicate auth-token chunks.
  // -------------------------------------------------------------------
  const allCookies = request.cookies.getAll()
  const staleCookieNames: string[] = []

  // Collect names of auth-token chunk cookies (e.g. sb-xxx-auth-token.0, .1, .2 ...)
  const authTokenChunkPattern = projectRef ? `sb-${projectRef}-auth-token.` : null

  allCookies.forEach((cookie) => {
    if (cookie.name.startsWith('sb-')) {
      // Cookie belongs to a DIFFERENT project → always delete
      if (projectRef && !cookie.name.startsWith(`sb-${projectRef}-`)) {
        staleCookieNames.push(cookie.name)
        request.cookies.delete(cookie.name)
      }
    }
  })

  // -------------------------------------------------------------------
  // 2. If total cookie header is dangerously large (>12KB), aggressively
  //    prune ALL sb- auth cookies to prevent 494 errors.
  //    The auth will be re-established via a fresh login.
  // -------------------------------------------------------------------
  const cookieSize = estimateCookieHeaderSize(request)
  const COOKIE_SIZE_LIMIT = 12_000 // 12KB safety margin (Vercel limit is ~16KB)

  if (cookieSize > COOKIE_SIZE_LIMIT) {
    request.cookies.getAll().forEach((cookie) => {
      if (cookie.name.startsWith('sb-') || cookie.name.includes('auth-token')) {
        staleCookieNames.push(cookie.name)
        request.cookies.delete(cookie.name)
      }
    })
  }

  const supabaseResponse = NextResponse.next({ request })

  // Set Max-Age=0 for stale cookies on response to wipe them from browser
  staleCookieNames.forEach((name) => {
    supabaseResponse.cookies.set(name, '', { maxAge: 0, path: '/' })
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy',
    {
      cookies: {
        encode: 'tokens-only',
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            supabaseResponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // IMPORTANT: Avoid writing any logic between createServerClient and
  // supabase.auth.getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // -------------------------------------------------------------------
  // 3. If user is not logged in, prune ALL sb- auth cookies to clear
  //    any orphaned chunks that are bloating headers.
  // -------------------------------------------------------------------
  if (!user) {
    request.cookies.getAll().forEach((cookie) => {
      if (cookie.name.startsWith('sb-') || cookie.name.includes('auth-token')) {
        supabaseResponse.cookies.set(cookie.name, '', { maxAge: 0, path: '/' })
      }
    })
  }

  // -------------------------------------------------------------------
  // 4. Even for authenticated users, prune excess auth-token chunk cookies.
  //    Supabase SSR splits the JWT into chunks (.0, .1, .2, etc.).
  //    After token refresh, old higher-numbered chunks can linger.
  // -------------------------------------------------------------------
  if (user && authTokenChunkPattern) {
    const baseTokenName = `sb-${projectRef}-auth-token`
    const chunkCookies = request.cookies
      .getAll()
      .filter((c) => c.name.startsWith(authTokenChunkPattern))
      .sort((a, b) => {
        const aIdx = parseInt(a.name.split('.').pop() || '0')
        const bIdx = parseInt(b.name.split('.').pop() || '0')
        return aIdx - bIdx
      })

    // Find the base auth-token cookie value to determine expected chunk count
    const baseCookie = request.cookies.get(baseTokenName)
    if (baseCookie) {
      // The base cookie contains the "base64url" token; chunks are only needed
      // when the token is too large. If we have the base cookie, remove chunks.
      // But if chunks exist, we need all of them. Remove any beyond what Supabase set.
      // A safe heuristic: if the response already set cookies, trust those;
      // otherwise, just ensure we don't have stale high-numbered chunks.
    }

    // Remove chunks with index > 4 (extremely rare to need more than 5 chunks)
    chunkCookies.forEach((c) => {
      const idx = parseInt(c.name.split('.').pop() || '0')
      if (idx > 4) {
        supabaseResponse.cookies.set(c.name, '', { maxAge: 0, path: '/' })
      }
    })
  }

  // -------------------------------------------------------------------
  // 5. Redirect unauthenticated users away from /dashboard
  // -------------------------------------------------------------------
  if (
    !user &&
    request.nextUrl.pathname.startsWith('/dashboard')
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    const redirectResponse = NextResponse.redirect(url)
    
    // Copy all set/cleared cookies to redirect response
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value)
    })
    
    return redirectResponse
  }

  return supabaseResponse
}
