import { generateEmbedding } from './embeddings'
import { vectorStore } from './vector-store'

export interface RAGContext {
  content: string
  documentName: string
  page: number
  article: string
  relevance: number
}

/**
 * Busca contexto relevante para una consulta
 */
export async function retrieveContext(
  query: string,
  topK: number = 3
): Promise<RAGContext[]> {
  // Generar embedding de la consulta
  const queryEmbedding = await generateEmbedding(query)

  // Buscar documentos similares - sin threshold para obtener los mejores resultados
  const results = await vectorStore.similaritySearch(queryEmbedding, topK)

  console.log(`[RAG] Query: "${query}"`)
  console.log(`[RAG] Found ${results.length} results`)

  if (results.length > 0) {
    console.log(`[RAG] Top result score: ${results[0].score}`)
  }

  // Formatear resultados
  return results.map(result => ({
    content: result.content,
    documentName: result.metadata.documentName,
    page: result.metadata.page,
    article: result.metadata.article || `Sección ${result.metadata.chunkIndex + 1}`,
    relevance: Math.round(result.score * 100)
  }))
}

/**
 * Construye el prompt para Claude con contexto RAG
 */
export function buildRAGPrompt(query: string, context: RAGContext[]): string {
  const contextText = context
    .map((ctx, idx) => {
      return `[Source ${idx + 1}] ${ctx.documentName} - ${ctx.article} (Page ${ctx.page}):\n${ctx.content}`
    })
    .join('\n\n---\n\n')

  const systemPrompt = process.env.SYSTEM_PROMPT || `You are a helpful assistant that answers questions based on the provided documents.

Instructions:
- Answer ONLY based on the context provided above
- If you cannot find relevant information, say so clearly
- Cite specific sources when appropriate (document and section)
- Use clear, professional, and precise language
- Structure your response in an organized way (use numbered lists when appropriate)
- Do NOT make up information not present in the context`

  return `${systemPrompt}

Relevant context from the knowledge base:

${contextText}

---

User question:
${query}

Answer:`
}

/**
 * Calcula el nivel de confianza de la respuesta basado en las similitudes
 */
export function calculateConfidence(contexts: RAGContext[]): number {
  if (contexts.length === 0) return 0

  const avgRelevance = contexts.reduce((sum, ctx) => sum + ctx.relevance, 0) / contexts.length

  return Math.round(avgRelevance)
}
