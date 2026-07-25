import { createBrowserClient } from '@supabase/ssr'

let client: ReturnType<typeof createBrowserClient> | undefined

export function createClient(supabaseUrl?: string, supabaseAnonKey?: string) {
  const url = supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'
  const key = supabaseAnonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy'

  const isBrowser = typeof window !== 'undefined'

  const options = {
    auth: {
      ...(!isBrowser
        ? {
            userStorage: {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
          }
        : {}),
    },
    cookies: {
      encode: 'tokens-only' as const,
      ...(!isBrowser
        ? {
            getAll() {
              return []
            },
            setAll() {},
          }
        : {}),
    },
  }

  if (!isBrowser) {
    return createBrowserClient(url, key, options)
  }

  if (!client) {
    client = createBrowserClient(url, key, options)
  }

  return client
}
