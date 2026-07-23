'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updatePresentationTitle(id: string, title: string) {
  const supabase = await createClient()
  await supabase.from('presentations').update({ title }).eq('id', id)
  revalidatePath(`/dashboard/presentation/${id}/edit`)
}

export async function createSlide(presentationId: string, orderIndex: number) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('slides')
    .insert({
      presentation_id: presentationId,
      type: 'multiple-choice',
      question_text: 'New Question',
      options: ['Option 1', 'Option 2'],
      order_index: orderIndex
    })
    .select()
    .single()
    
  if (error) throw error
  revalidatePath(`/dashboard/presentation/${presentationId}/edit`)
  return data
}

export async function updateSlide(slideId: string, updates: Record<string, unknown>) {
  const supabase = await createClient()
  const { error } = await supabase.from('slides').update(updates).eq('id', slideId)
  if (error) throw error
  // Not revalidating path here to allow optimistic UI updates in the client
}

export async function deleteSlide(slideId: string, presentationId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('slides').delete().eq('id', slideId)
  if (error) throw error
  revalidatePath(`/dashboard/presentation/${presentationId}/edit`)
}
