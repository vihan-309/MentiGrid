import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import {
  User,
  Mail,
  Calendar,
  Presentation as PresentationIcon,
  ShieldCheck,
  Edit,
  ArrowLeft,
  Sparkles,
} from 'lucide-react'

interface UserProfile {
  id: string
  first_name?: string
  last_name?: string
  full_name?: string
  email?: string
  avatar_url?: string | null
  bio?: string | null
  role?: string
  created_at?: string
}

interface UserPresentation {
  id: string
  title: string
  access_code: string
  created_at: string
  is_active?: boolean
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: profileUserId } = await params
  const supabase = await createClient()

  // Get current logged-in user
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  const isOwner = currentUser?.id === profileUserId

  // Fetch target user's profile from database
  let profileData: UserProfile | null = null

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', profileUserId)
      .single()
    
    if (profile) {
      profileData = profile as UserProfile
    }
  } catch (err) {
    console.warn('Profile DB lookup note:', err)
  }

  // If viewing own profile and DB profile not found, fallback to current user metadata
  if (!profileData && isOwner && currentUser) {
    const meta = currentUser.user_metadata || {}
    profileData = {
      id: currentUser.id,
      first_name: meta.first_name || meta.full_name?.split(' ')[0] || 'User',
      last_name: meta.last_name || meta.full_name?.split(' ').slice(1).join(' ') || '',
      full_name: meta.full_name || currentUser.email?.split('@')[0] || 'User',
      email: currentUser.email,
      avatar_url: meta.avatar_url || null,
      bio: meta.bio || null,
      role: 'Presenter',
      created_at: currentUser.created_at,
    }
  }

  // If no profile found at all
  if (!profileData) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-center p-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-400">
            <User className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold">Profile Not Found</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            The profile you are looking for does not exist or has been removed.
          </p>
          <Link href="/dashboard">
            <Button className="rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 mt-2">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // Fetch presentations created by this user
  let presentations: UserPresentation[] = []
  try {
    const { data: userPresentations } = await supabase
      .from('presentations')
      .select('id, title, access_code, created_at, is_active')
      .eq('user_id', profileUserId)
      .order('created_at', { ascending: false })
    
    if (userPresentations) {
      presentations = userPresentations as UserPresentation[]
    }
  } catch (err) {
    console.warn('Presentations lookup note:', err)
  }

  const fullName = profileData.full_name || `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || profileData.email?.split('@')[0] || 'MentiGrid User'
  const initial = (fullName.charAt(0) || profileData.email?.charAt(0) || 'U').toUpperCase()

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950 text-slate-900 dark:text-white transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/60 dark:border-slate-800/60 bg-[#f5f5f7]/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Link href="/dashboard" className="font-black text-xl tracking-tighter text-[#0066ff] dark:text-blue-400">
              MentiGrid
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isOwner && (
              <Link href="/dashboard/settings">
                <Button size="sm" className="rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs gap-1.5 shadow-sm">
                  <Edit className="h-3.5 w-3.5" />
                  Edit Profile
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Profile Header Banner & Card */}
        <div className="relative bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
            {/* Avatar Image */}
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden shrink-0 border-4 border-white dark:border-slate-800 shadow-xl bg-slate-100 dark:bg-slate-800">
              {profileData.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={profileData.avatar_url} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-4xl shadow-inner">
                  {initial}
                </div>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center sm:text-left space-y-3">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {fullName}
                </h1>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profileData.role || 'Presenter'}
                </span>
              </div>

              {profileData.email && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center sm:justify-start gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {profileData.email}
                </p>
              )}

              {profileData.bio ? (
                <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed pt-1">
                  {profileData.bio}
                </p>
              ) : (
                <p className="text-xs italic text-slate-400 dark:text-slate-500 pt-1">
                  No bio provided yet.
                </p>
              )}

              {/* Stats Bar */}
              <div className="pt-4 flex flex-wrap items-center justify-center sm:justify-start gap-6 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <PresentationIcon className="h-4 w-4 text-blue-500" />
                  <span><strong className="text-slate-900 dark:text-white">{presentations.length}</strong> Decks Created</span>
                </div>

                {profileData.created_at && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-emerald-500" />
                    <span>Joined {new Date(profileData.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Public Decks Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-500" />
              Presentation Decks ({presentations.length})
            </h2>
          </div>

          {presentations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {presentations.map((deck) => (
                <div
                  key={deck.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4 hover:border-blue-500 transition-all"
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2.5 py-0.5 rounded-full">
                      Code: {deck.access_code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                      {deck.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>{new Date(deck.created_at).toLocaleDateString()}</span>
                    {isOwner && (
                      <Link href={`/dashboard/presentation/${deck.id}/edit`} className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
                        Edit Deck →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                This user has not created any public presentation decks yet.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
