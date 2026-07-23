'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateCurrentSlide(presentationId: string, index: number) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('presentations')
    .update({ current_slide_index: index, is_presenting: true })
    .eq('id', presentationId)
    
  if (error) {
    // Fallback if is_presenting column is not in DB yet
    await supabase.from('presentations').update({ current_slide_index: index }).eq('id', presentationId)
  }
}

export async function startPresentation(presentationId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('presentations')
    .update({ is_presenting: true, current_slide_index: 0 })
    .eq('id', presentationId)
    
  if (error) {
    await supabase.from('presentations').update({ current_slide_index: 0 }).eq('id', presentationId)
  }
}

export async function resetPresentation(presentationId: string) {
  const supabase = await createClient()
  
  // Delete all responses for this presentation
  await supabase.from('responses').delete().eq('presentation_id', presentationId)
  
  // Delete all participants for this presentation
  await supabase.from('participants').delete().eq('presentation_id', presentationId)
  
  // Reset presentation state to slide 0, keep presenting
  const { error } = await supabase
    .from('presentations')
    .update({ current_slide_index: 0, is_presenting: true })
    .eq('id', presentationId)
    
  if (error) {
    await supabase.from('presentations').update({ current_slide_index: 0 }).eq('id', presentationId)
  }
  
  return { success: true }
}
