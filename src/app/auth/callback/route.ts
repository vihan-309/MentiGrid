import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  let next = searchParams.get('next') ?? '/dashboard'

  // Prevent open redirect vulnerabilities
  if (!next.startsWith('/') || next.startsWith('//')) {
    next = '/dashboard'
  }

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Auto-recovery mechanism: If a user has a massively large avatar (Base64 string) in their metadata,
      // it causes the Next.js/Vercel header limit error (494 REQUEST_HEADER_TOO_LARGE) due to too many cookie chunks.
      // We explicitly check for this here after login and clean it up to prevent them from being locked out.
      const { data: { user } } = await supabase.auth.getUser()
      if (user && user.user_metadata && typeof user.user_metadata.avatar_url === 'string' && user.user_metadata.avatar_url.startsWith('data:image')) {
        await supabase.auth.updateUser({
          data: { avatar_url: '' }
        })
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // return the user to an error page with some instructions
  return NextResponse.redirect(`${origin}/login?error=Could not verify email`)
}
