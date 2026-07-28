'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, ShieldCheck, GraduationCap, ArrowRight } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

export function LoginForm() {
  const [roleTab, setRoleTab] = useState<'admin' | 'student'>('admin')
  
  // Admin Login State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [keepLoggedIn, setKeepLoggedIn] = useState(true)
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  // Student Login State
  const [accessCode, setAccessCode] = useState('')
  const [registrationNo, setRegistrationNo] = useState('')
  const [studentName, setStudentName] = useState('')
  const [isJoining, setIsJoining] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  // Handle Admin Authentication
  async function handleAdminAuth(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const redirectUrl = typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost')
        ? `${window.location.origin}/auth/callback`
        : 'https://mentigrid.vercel.app/auth/callback'

      const normalizedEmail = email.trim().toLowerCase()
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: redirectUrl,
          },
        })
        if (error) throw error
        toast.success('Check your email for the confirmation link.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })
        if (error) throw error
        toast.success('Logged in as Admin successfully!')
        router.push('/dashboard')
        router.refresh()
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Admin authentication failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  // Handle Student Join Code
  const handleStudentJoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!accessCode || accessCode.length !== 6) {
      toast.error('Please enter a valid 6-digit access code')
      return
    }
    if (!registrationNo.trim()) {
      toast.error('Please enter your Registration Number')
      return
    }
    setIsJoining(true)
    if (studentName.trim()) {
      localStorage.setItem('vibepoll_student_name', studentName.trim())
    }
    localStorage.setItem('vibepoll_registration_no', registrationNo.trim())
    router.push(`/join/${accessCode}`)
  }

  return (
    <div className="min-h-screen w-full bg-[#f4f4f6] dark:bg-slate-950 text-slate-900 dark:text-white transition-colors flex flex-col items-center justify-center p-4 sm:p-6 md:p-10 relative overflow-hidden">
      {/* Liquid Glass Background Ambient Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 bg-gradient-to-tr from-blue-300/20 via-indigo-300/15 to-purple-300/20 dark:from-blue-600/10 dark:via-indigo-600/10 dark:to-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-60 sm:w-72 h-60 sm:h-72 bg-gradient-to-br from-emerald-300/15 to-teal-300/15 dark:from-emerald-600/10 dark:to-teal-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Bar for Mobile/Desktop */}
      <header className="w-full max-w-md flex items-center justify-end z-20 mb-2 sm:mb-4 px-1">
        <ThemeToggle />
      </header>

      {/* CENTER AREA: Welcome to MentiGrid + Liquid Glass Card */}
      <div className="w-full max-w-md flex flex-col items-center gap-3 sm:gap-4 z-10 my-auto">
        {/* Welcome to MentiGrid Title in Electric Blue */}
        <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white text-center">
          Welcome to <span className="text-[#0066ff] dark:text-blue-500 font-black">MentiGrid</span>
        </h1>

        {/* Centered Liquid Glass Login Card */}
        <div className="w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl rounded-[1.75rem] sm:rounded-[2.25rem] p-5 sm:p-8 md:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-white/80 dark:border-slate-800/80 border-t-white dark:border-t-slate-700/60 ring-1 ring-black/5 dark:ring-white/5 transition-all">
          {/* Card Header & Role Switcher */}
          <div className="flex items-center justify-between mb-5 sm:mb-6 gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white shrink-0">
              {isSignUp ? 'Create Account' : 'Log in'}
            </h2>

            {/* Role Selection Tabs */}
            <div className="flex bg-slate-100/90 dark:bg-slate-800/90 backdrop-blur-md p-1 rounded-full border border-slate-200/50 dark:border-slate-700/50 shrink-0">
              <button
                type="button"
                onClick={() => setRoleTab('admin')}
                className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  roleTab === 'admin'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </button>
              <button
                type="button"
                onClick={() => setRoleTab('student')}
                className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  roleTab === 'student'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Student
              </button>
            </div>
          </div>

          {/* ADMIN FORM */}
          {roleTab === 'admin' ? (
            <form onSubmit={handleAdminAuth} className="space-y-4 sm:space-y-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Email or Username
                </Label>
                <Input
                  type="email"
                  required
                  placeholder="Email or Username"
                  value={email}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 sm:h-12 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none bg-transparent px-0 text-sm sm:text-base focus-visible:ring-0 focus-visible:border-slate-900 dark:focus-visible:border-white transition-colors"
                />
              </div>

              <div className="space-y-1.5 relative">
                <Label className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 sm:h-12 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none bg-transparent px-0 pr-10 text-sm sm:text-base focus-visible:ring-0 focus-visible:border-slate-900 dark:focus-visible:border-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
                  <input
                    type="checkbox"
                    checked={keepLoggedIn}
                    onChange={(e) => setKeepLoggedIn(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-slate-900 focus:ring-slate-900"
                  />
                  Keep me logged in
                </label>

                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => toast.info('Please contact admin support to reset password.')}
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 sm:h-14 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-extrabold text-sm sm:text-base rounded-2xl transition-all shadow-sm hover:shadow-md mt-2 cursor-pointer"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : isSignUp ? 'Create Account' : 'Log in now'}
              </Button>

            </form>
          ) : (
            /* STUDENT FORM */
            <form onSubmit={handleStudentJoin} className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Presentation Code <span className="text-red-500">*</span>
                </Label>
                <Input
                  required
                  maxLength={6}
                  placeholder="e.g. 123456"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value.replace(/\D/g, ''))}
                  className="h-12 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none bg-transparent px-0 font-mono font-bold tracking-widest text-lg focus-visible:ring-0 focus-visible:border-slate-900 dark:focus-visible:border-white transition-colors"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Registration Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  required
                  placeholder="e.g. REG2024001"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value.toUpperCase())}
                  className="h-12 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none bg-transparent px-0 font-mono font-bold text-base focus-visible:ring-0 focus-visible:border-slate-900 dark:focus-visible:border-white transition-colors uppercase"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Your Name (Optional)
                </Label>
                <Input
                  placeholder="e.g. Alex Smith"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="h-12 border-0 border-b border-slate-200 dark:border-slate-800 rounded-none bg-transparent px-0 text-base focus-visible:ring-0 focus-visible:border-slate-900 dark:focus-visible:border-white transition-colors"
                />
              </div>

              <Button
                type="submit"
                disabled={isJoining || accessCode.length !== 6 || !registrationNo.trim()}
                className="w-full h-14 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-base rounded-2xl transition-all shadow-sm hover:shadow-md mt-4 flex items-center justify-center gap-2"
              >
                {isJoining ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Join Session <ArrowRight className="h-4 w-4" /></>}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* BOTTOM FOOTER: Register Link */}
      <div className="z-10 pb-2 text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
        {isSignUp ? (
          <p>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => setIsSignUp(false)}
              className="font-bold text-slate-900 dark:text-white underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              Log in now
            </button>
          </p>
        ) : (
          <p>
            Not a member yet?{' '}
            <button
              type="button"
              onClick={() => setIsSignUp(true)}
              className="font-bold text-slate-900 dark:text-white underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              Register now
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
