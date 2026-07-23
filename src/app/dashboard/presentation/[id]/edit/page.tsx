import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PresentationEditor } from './presentation-editor'

export default async function EditPresentationPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch presentation
  const { data: presentation, error: pError } = await supabase
    .from('presentations')
    .select('*')
    .eq('id', id)
    .single()

  if (pError || !presentation) {
    notFound()
  }

  // Fetch slides
  const { data: slides, error: sError } = await supabase
    .from('slides')
    .select('*')
    .eq('presentation_id', id)
    .order('order_index', { ascending: true })

  if (sError) {
    console.error('Failed to load slides', sError)
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col -mx-6 -mt-6 -mb-20 overflow-hidden">
      <PresentationEditor presentation={presentation} initialSlides={slides || []} />
    </div>
  )
}
