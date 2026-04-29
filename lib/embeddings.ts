import OpenAI from 'openai'

/**
 * Genera embeddings usando OpenAI text-embedding-3-small
 * Producción ready - 1536 dimensiones
 */

export interface Embedding {
  vector: number[]
  text: string
  metadata: Record<string, unknown>
}

// Lazy initialization - solo se inicializa cuando se usa
let openaiClient: OpenAI | null = null

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  }
  return openaiClient
}

/**
 * Genera un embedding para un texto usando OpenAI
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const openai = getOpenAIClient()
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
      encoding_format: 'float'
    })

    return response.data[0].embedding
  } catch (error) {
    console.error('Error generating embedding:', error)
    throw new Error('Failed to generate embedding')
  }
}

/**
 * Genera embeddings para múltiples textos en batch
 * Procesa en lotes para no exceder límites de tokens de OpenAI
 *
 * Límites de text-embedding-3-small:
 * - 8,192 tokens máximo por request (TOTAL del batch, no por texto)
 * - ~3-4 caracteres por token en español
 * - Procesamos en batches pequeños y truncamos agresivamente
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  try {
    const openai = getOpenAIClient()
    const allEmbeddings: number[][] = []

    // Límites conservadores para evitar errores
    const MAX_CHARS_PER_TEXT = 6000 // ~1,500 tokens por texto
    const BATCH_SIZE = 5 // Solo 5 textos por batch = ~7,500 tokens total

    const totalBatches = Math.ceil(texts.length / BATCH_SIZE)

    console.log(`[Embeddings] Generando embeddings para ${texts.length} textos en ${totalBatches} batches`)

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE)
      const batchNum = Math.floor(i / BATCH_SIZE) + 1

      // Truncar cada texto al límite seguro
      const truncatedBatch = batch.map(text => {
        if (text.length > MAX_CHARS_PER_TEXT) {
          console.warn(`[Embeddings] Truncando texto de ${text.length} a ${MAX_CHARS_PER_TEXT} caracteres`)
          return text.slice(0, MAX_CHARS_PER_TEXT)
        }
        return text
      })

      console.log(`[Embeddings] Procesando batch ${batchNum}/${totalBatches} (${batch.length} textos)`)

      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: truncatedBatch,
        encoding_format: 'float'
      })

      allEmbeddings.push(...response.data.map(item => item.embedding))
    }

    console.log(`[Embeddings] ✅ Generados ${allEmbeddings.length} embeddings exitosamente`)

    return allEmbeddings
  } catch (error) {
    console.error('Error generating embeddings:', error)
    throw new Error('Failed to generate embeddings')
  }
}

/**
 * Calcula similitud coseno entre dos vectores
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have same length')
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i]
    normA += vecA[i] * vecA[i]
    normB += vecB[i] * vecB[i]
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}
