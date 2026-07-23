export interface ExportSlide {
  type?: string
  question_text?: string
  options?: unknown
}

export interface ExportPresentation {
  title?: string
  access_code?: string
  created_at?: string
}

export function downloadPresentationJSON(presentation: ExportPresentation, slides: ExportSlide[] = []) {
  const title = presentation.title || 'Untitled Presentation'
  const exportData = {
    title,
    access_code: presentation.access_code || '',
    created_at: presentation.created_at || new Date().toISOString(),
    total_slides: slides.length,
    slides: slides.map((slide, idx) => ({
      slide_number: idx + 1,
      type: slide.type,
      question: slide.question_text || '',
      options: slide.options || []
    }))
  }

  const jsonString = JSON.stringify(exportData, null, 2)
  const blob = new Blob([jsonString], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  const filename = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_presentation.json`
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
