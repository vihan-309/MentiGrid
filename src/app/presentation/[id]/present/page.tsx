import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PresenterView } from './presenter-view'

export default async function PresentPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Need to ensure the user is the owner
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const { data: presentation, error: pError } = await supabase
    .from('presentations')
    .select('*')
    .eq('id', id)
    .single()

  if (pError || !presentation) {
    notFound()
  }

  if (presentation.user_id !== user.id) {
    redirect('/dashboard') // Unauthorized
  }

  const { data: slides, error: sError } = await supabase
    .from('slides')
    .select('*')
    .eq('presentation_id', id)
    .order('order_index', { ascending: true })

  if (sError) {
    console.error('Failed to load slides', sError)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white selection:bg-indigo-500/30">
      <PresenterView 
        presentation={presentation} 
        slides={slides || []} 
        supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'}
        supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy'}
      />
    </div>
  )
}
