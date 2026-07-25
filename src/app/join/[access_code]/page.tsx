import { createClient } from '@/lib/supabase/server'
import { ParticipantView } from './participant-view'
import Link from 'next/link'
import { ArrowLeft, AlertCircle } from 'lucide-react'

export default async function JoinPage({
  params
}: {
  params: Promise<{ access_code: string }>
}) {
  const { access_code } = await params
  const supabase = await createClient()

  // Fetch presentation by access code
  const { data: presentation, error: pError } = await supabase
    .from('presentations')
    .select('*')
    .eq('access_code', access_code)
    .maybeSingle()

  if (pError || !presentation) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-[#f4f4f6] dark:bg-slate-950 text-slate-900 dark:text-white">
        <div className="w-full max-w-md p-8 bg-white dark:bg-slate-900 rounded-[2.25rem] border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-4">
          <div className="h-16 w-16 bg-red-100 dark:bg-red-900/40 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold">Presentation Not Found</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No active presentation found with code <span className="font-mono font-bold text-slate-900 dark:text-white">{access_code}</span>. Please check the 6-digit code and try again.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-sm hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="h-4 w-4" /> Try Again
          </Link>
        </div>
      </div>
    )
  }

  // Fetch slides for presentation
  const { data: slides } = await supabase
    .from('slides')
    .select('*')
    .eq('presentation_id', presentation.id)
    .order('order_index', { ascending: true })

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 dark:bg-slate-950">
      <ParticipantView 
        presentation={presentation} 
        slides={slides || []} 
        supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'}
        supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy'}
      />
    </div>
  )
}
