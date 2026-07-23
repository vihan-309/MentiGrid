export interface AttendanceParticipant {
  session_id?: string
  id?: string
  registration_no?: string
  student_name?: string
  joined_at?: string
}

export interface AttendanceResponse {
  participant_session_id?: string
  created_at?: string
  response_value?: unknown
}

/**
 * Export attendance data as a CSV file that opens natively in Excel.
 * Merges participant records and response metadata seamlessly.
 */
export function downloadAttendanceCSV(
  participants: AttendanceParticipant[],
  responses: AttendanceResponse[],
  presentationTitle: string
) {
  const BOM = '\uFEFF'
  const header = ['S.No', 'Registration Number', 'Student Name', 'Joined / Voted At']

  // Map to deduplicate participants by session_id
  const studentMap = new Map<string, { regNo: string; name: string; date: string }>()

  // 1. Process participants table records
  if (Array.isArray(participants)) {
    participants.forEach((p, idx) => {
      const key = p.session_id || p.id || `p_${idx}`
      studentMap.set(key, {
        regNo: p.registration_no || '—',
        name: p.student_name || `Student #${idx + 1}`,
        date: p.joined_at ? new Date(p.joined_at).toLocaleString() : new Date().toLocaleString()
      })
    })
  }

  // 2. Process responses table records (extract encoded metadata like [REG|NAME]:::)
  if (Array.isArray(responses)) {
    responses.forEach((r, idx) => {
      const key = r.participant_session_id || `r_${idx}`
      let regNo = '—'
      let name = `Student #${studentMap.size + 1}`
      const date = r.created_at ? new Date(r.created_at).toLocaleString() : new Date().toLocaleString()

      const match = typeof r.response_value === 'string' ? r.response_value.match(/^\[(.*?)\|(.*?)\]:::/) : null
      if (match) {
        if (match[1] && match[1] !== 'N/A') regNo = match[1]
        if (match[2] && match[2] !== 'Student') name = match[2]
      }

      if (!studentMap.has(key)) {
        studentMap.set(key, { regNo, name, date })
      } else {
        const existing = studentMap.get(key)!
        if (existing.regNo === '—' && regNo !== '—') existing.regNo = regNo
        if (existing.name.startsWith('Student #') && name && !name.startsWith('Student #')) existing.name = name
      }
    })
  }

  const rowsList = Array.from(studentMap.values())

  const rows = rowsList.map((p, i) => [
    String(i + 1),
    csvEscape(p.regNo),
    csvEscape(p.name),
    csvEscape(p.date)
  ])

  const csv =
    BOM +
    header.join(',') +
    '\n' +
    rows.map((r) => r.join(',')).join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  const safeTitle = presentationTitle.replace(/[^a-z0-9]/gi, '_').substring(0, 40)
  const dateStr = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `Attendance_${safeTitle}_${dateStr}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}
