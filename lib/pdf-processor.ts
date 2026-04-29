import { extractText, getDocumentProxy } from 'unpdf'

export interface PDFChunk {
  content: string
  page: number
  chunkIndex: number
}

export interface PDFMetadata {
  text: string
  numpages: number
}

/**
 * Extrae texto y metadata de un buffer PDF usando unpdf
 */
export async function extractPDFData(buffer: Buffer): Promise<PDFMetadata> {
  // Convertir Buffer a Uint8Array
  const uint8Array = new Uint8Array(buffer)

  // Cargar el documento PDF
  const pdf = await getDocumentProxy(uint8Array)

  // Extraer texto de todas las páginas combinadas
  const { totalPages, text } = await extractText(pdf, { mergePages: true })

  if (!text || text.trim().length === 0) {
    throw new Error('El PDF no contiene texto extraíble')
  }

  return {
    text,
    numpages: totalPages
  }
}

/**
 * Extrae solo el texto de un buffer PDF
 */
export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const data = await extractPDFData(buffer)
  return data.text
}

/**
 * Obtiene el número de páginas del PDF
 */
export async function getPDFPageCount(buffer: Buffer): Promise<number> {
  try {
    const data = await extractPDFData(buffer)
    return data.numpages
  } catch (error) {
    console.error('Error getting PDF page count:', error)
    return 0
  }
}

/**
 * Divide texto en chunks de tamaño apropiado para embeddings
 * Máximo 1500 caracteres por chunk (límite estricto para embeddings)
 */
export function chunkText(text: string, chunkSize: number = 1500, overlap: number = 150): PDFChunk[] {
  const chunks: PDFChunk[] = []
  const MAX_CHUNK_SIZE = 1500 // Límite estricto

  // Normalizar espacios en blanco pero PRESERVAR saltos de línea
  const cleanedText = text
    .replace(/[ \t]+/g, ' ')        // Múltiples espacios/tabs → un espacio
    .replace(/\n{3,}/g, '\n\n')     // Múltiples saltos de línea → dos saltos
    .trim()

  // Dividir por párrafos (saltos de línea dobles)
  let paragraphs = cleanedText.split(/\n\n+/).filter(p => p.trim().length > 0)

  // Si hay muy pocos párrafos (PDF mal formateado), dividir por saltos simples
  if (paragraphs.length < 5) {
    paragraphs = cleanedText.split(/\n+/).filter(p => p.trim().length > 0)
  }

  console.log(`[Chunking] Total de párrafos: ${paragraphs.length}`)

  let currentChunk = ''
  let chunkIndex = 0

  for (const paragraph of paragraphs) {
    const paragraphClean = paragraph.trim()

    // Si el párrafo en sí es muy largo, dividirlo por oraciones
    if (paragraphClean.length > MAX_CHUNK_SIZE) {
      console.warn(`[Chunking] Párrafo muy largo (${paragraphClean.length} chars), dividiendo...`)

      // Guardar chunk actual si existe
      if (currentChunk.trim()) {
        chunks.push({
          content: currentChunk.trim(),
          page: Math.floor(chunkIndex / 2),
          chunkIndex
        })
        chunkIndex++
        currentChunk = ''
      }

      // Dividir párrafo largo por oraciones
      const sentences = paragraphClean.match(/[^.!?]+[.!?]+/g) || [paragraphClean]

      for (const sentence of sentences) {
        if ((currentChunk + sentence).length > MAX_CHUNK_SIZE && currentChunk.length > 0) {
          chunks.push({
            content: currentChunk.trim(),
            page: Math.floor(chunkIndex / 2),
            chunkIndex
          })
          chunkIndex++

          // Mantener overlap
          const words = currentChunk.split(' ')
          const overlapWords = words.slice(-Math.floor(overlap / 5))
          currentChunk = overlapWords.join(' ') + ' ' + sentence.trim()
        } else {
          currentChunk += (currentChunk ? ' ' : '') + sentence.trim()
        }
      }
      continue
    }

    // Lógica normal para párrafos de tamaño razonable
    // Usar límite más estricto para no exceder MAX_CHUNK_SIZE
    const safeLimit = Math.min(chunkSize, MAX_CHUNK_SIZE * 0.8) // 1200 chars

    if ((currentChunk + paragraphClean).length > safeLimit && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        page: Math.floor(chunkIndex / 2),
        chunkIndex
      })

      // Mantener overlap
      const words = currentChunk.split(' ')
      const overlapWords = words.slice(-Math.floor(overlap / 5))
      currentChunk = overlapWords.join(' ') + '\n\n' + paragraphClean
      chunkIndex++
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraphClean
    }

    // Forzar creación de chunk si se acerca al límite máximo
    if (currentChunk.length > safeLimit) {
      chunks.push({
        content: currentChunk.trim(),
        page: Math.floor(chunkIndex / 2),
        chunkIndex
      })
      chunkIndex++
      currentChunk = ''
    }
  }

  // Agregar el último chunk
  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      page: Math.floor(chunkIndex / 2),
      chunkIndex
    })
  }

  console.log(`[Chunking] ✅ Generados ${chunks.length} chunks`)
  chunks.forEach((chunk, idx) => {
    console.log(`[Chunking] Chunk ${idx + 1}: ${chunk.content.length} caracteres`)
  })

  // Validar que ningún chunk exceda el límite
  const oversizedChunks = chunks.filter(c => c.content.length > MAX_CHUNK_SIZE)
  if (oversizedChunks.length > 0) {
    console.error(`[Chunking] ERROR: ${oversizedChunks.length} chunks exceden el límite de ${MAX_CHUNK_SIZE} caracteres`)
  }

  return chunks
}

/**
 * Procesa un PDF completo: extrae texto y genera chunks
 * Retorna los chunks y el número de páginas
 */
export async function processPDF(buffer: Buffer): Promise<{ chunks: PDFChunk[], pages: number }> {
  const data = await extractPDFData(buffer)
  const chunks = chunkText(data.text)
  return {
    chunks,
    pages: data.numpages
  }
}
