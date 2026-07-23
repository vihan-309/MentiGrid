'use server'

import { createClient } from '@/lib/supabase/server'

export async function submitResponse(
  slideId: string, 
  presentationId: string, 
  participantSessionId: string, 
  responseValue: string,
  studentName?: string | null,
  registrationNo?: string | null
) {
  const supabase = await createClient()
  
  // Format response_value to attach student info if available: "[REG|NAME]:::Value" or plain "Value"
  let finalValue = responseValue
  if (registrationNo || studentName) {
    const meta = `${registrationNo || 'N/A'}|${studentName || 'Student'}`
    finalValue = `[${meta}]:::${responseValue}`
  }

  const { error } = await supabase
    .from('responses')
    .insert({
      slide_id: slideId,
      presentation_id: presentationId,
      participant_session_id: participantSessionId,
      response_value: finalValue
    })
    
  if (error) {
    // Check if it's a unique constraint violation (already answered)
    if (error.code === '23505') {
      return { success: false, error: 'You have already answered this question.' }
    }
    console.error('Failed to submit response:', error)
    return { success: false, error: 'Failed to submit response.' }
  }

  // Also try registering participant in participants table
  try {
    await supabase.from('participants').upsert(
      {
        presentation_id: presentationId,
        session_id: participantSessionId,
        student_name: studentName || null,
        registration_no: registrationNo || null,
        joined_at: new Date().toISOString(),
      },
      { onConflict: 'presentation_id,session_id' }
    )
  } catch {
    // Ignore if participants table doesn't exist
  }
  
  return { success: true }
}

export async function deleteResponse(slideId: string, participantSessionId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('responses')
    .delete()
    .eq('slide_id', slideId)
    .eq('participant_session_id', participantSessionId)

  if (error) {
    console.error('Failed to delete response:', error)
    return { success: false, error: 'Failed to delete response.' }
  }

  return { success: true }
}

export async function registerParticipant(
  presentationId: string,
  sessionId: string,
  studentName: string | null,
  registrationNo: string | null
) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('participants')
    .upsert(
      {
        presentation_id: presentationId,
        session_id: sessionId,
        student_name: studentName || null,
        registration_no: registrationNo || null,
        joined_at: new Date().toISOString(),
      },
      { onConflict: 'presentation_id,session_id' }
    )

  if (error) {
    console.error('Failed to register participant:', error)
    return { success: false, error: 'Failed to register participant.' }
  }

  return { success: true }
}
