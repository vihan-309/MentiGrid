'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

function generateAccessCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function createPresentation() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const accessCode = generateAccessCode()

  const { data, error } = await supabase
    .from('presentations')
    .insert({
      user_id: user.id,
      title: 'Untitled Presentation',
      access_code: accessCode,
      is_active: true
    })
    .select()
    .single()

  if (error || !data) {
    console.error('Failed to create presentation:', error)
    throw new Error('Failed to create presentation')
  }

  await supabase.from('slides').insert({
    presentation_id: data.id,
    type: 'multiple-choice',
    question_text: 'What is the most important skill for a modern designer?',
    options: ['Empathy / User Research', 'Systems Thinking', 'Visual / UI Craft', 'Communication'],
    order_index: 0
  })

  revalidatePath('/dashboard')
  redirect(`/dashboard/presentation/${data.id}/edit`)
}

// Soft delete: move presentation to Trash Bin by setting is_active = false
export async function moveToTrash(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .update({ is_active: false })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[moveToTrash] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// Alias deletePresentation to moveToTrash for seamless soft-delete experience
export async function deletePresentation(id: string) {
  return moveToTrash(id)
}

// Restore presentation from Trash Bin back to active presentations
export async function restoreFromTrash(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .update({ is_active: true })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[restoreFromTrash] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// Permanently delete presentation from database
export async function deletePresentationPermanently(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[deletePresentationPermanently] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// Move all active presentations to Trash Bin
export async function moveAllToTrash() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .update({ is_active: false })
    .eq('user_id', user.id)
    .eq('is_active', true)

  if (error) {
    console.error('[moveAllToTrash] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// Permanently delete all trashed presentations
export async function emptyTrash() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('user_id', user.id)
    .eq('is_active', false)

  if (error) {
    console.error('[emptyTrash] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// Permanently delete ALL presentations (both active and trash)
export async function deleteAllPresentations() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be logged in.' }

  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('user_id', user.id)

  if (error) {
    console.error('[deleteAllPresentations] error:', error.message)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}
