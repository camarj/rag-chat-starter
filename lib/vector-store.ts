import { Pinecone, Index } from '@pinecone-database/pinecone'

export interface VectorDocument {
  id: string
  content: string
  embedding: number[]
  metadata: {
    documentName: string
    page: number
    chunkIndex: number
    article?: string
  }
}

/**
 * Pinecone vector store para producción
 */
class PineconeVectorStore {
  private pinecone: Pinecone | null = null
  private indexName: string
  private index: Index | null = null

  constructor() {
    this.indexName = process.env.PINECONE_INDEX || 'rag-chat-starter'
  }

  /**
   * Lazy initialization del cliente de Pinecone
   */
  private getPineconeClient(): Pinecone {
    if (!this.pinecone) {
      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY!
      })
    }
    return this.pinecone
  }

  /**
   * Inicializa la conexión al índice
   */
  private async getIndex() {
    if (!this.index) {
      const client = this.getPineconeClient()
      this.index = client.index(this.indexName)
    }
    return this.index
  }

  /**
   * Agrega documentos al store
   */
  async addDocuments(documents: VectorDocument[]): Promise<void> {
    try {
      const index = await this.getIndex()

      // Convertir documentos al formato de Pinecone
      const vectors = documents.map(doc => ({
        id: doc.id,
        values: doc.embedding,
        metadata: {
          content: doc.content,
          documentName: doc.metadata.documentName,
          page: doc.metadata.page,
          chunkIndex: doc.metadata.chunkIndex,
          article: doc.metadata.article || ''
        }
      }))

      // Upsert en batches de 100
      const batchSize = 100
      for (let i = 0; i < vectors.length; i += batchSize) {
        const batch = vectors.slice(i, i + batchSize)
        await index.upsert(batch)
      }

      console.log(`Successfully added ${documents.length} documents to Pinecone`)
    } catch (error) {
      console.error('Error adding documents to Pinecone:', error)
      throw new Error('Failed to add documents to vector store')
    }
  }

  /**
   * Busca documentos similares usando Pinecone
   */
  async similaritySearch(
    queryEmbedding: number[],
    k: number = 5,
    threshold?: number
  ): Promise<Array<VectorDocument & { score: number }>> {
    try {
      const index = await this.getIndex()

      // Query Pinecone
      const queryResponse = await index.query({
        vector: queryEmbedding,
        topK: k,
        includeMetadata: true,
        includeValues: true
      })

      console.log(`[Pinecone] Query returned ${queryResponse.matches?.length || 0} matches`)

      // Convertir resultados de Pinecone al formato VectorDocument
      const results = (queryResponse.matches || [])
        .filter((match) => {
          const score = match.score ?? 0
          return threshold === undefined || score >= threshold
        })
        .map((match) => ({
          id: match.id,
          content: String(match.metadata?.content || ''),
          embedding: match.values || [],
          metadata: {
            documentName: String(match.metadata?.documentName || ''),
            page: Number(match.metadata?.page || 0),
            chunkIndex: Number(match.metadata?.chunkIndex || 0),
            article: String(match.metadata?.article || '')
          },
          score: match.score ?? 0
        }))

      return results
    } catch (error) {
      console.error('Error searching in Pinecone:', error)
      throw new Error('Failed to search vector store')
    }
  }

  /**
   * Obtiene el número total de documentos
   */
  async getDocumentCount(): Promise<number> {
    try {
      const index = await this.getIndex()
      const stats = await index.describeIndexStats()
      return stats.totalRecordCount || 0
    } catch (error) {
      console.error('Error getting document count:', error)
      return 0
    }
  }

  /**
   * Limpia todos los documentos
   */
  async clear(): Promise<void> {
    try {
      const index = await this.getIndex()
      await index.deleteAll()
      console.log('Cleared all documents from Pinecone')
    } catch (error) {
      console.error('Error clearing Pinecone:', error)
      throw new Error('Failed to clear vector store')
    }
  }

  /**
   * Elimina documentos por ID
   */
  async deleteDocuments(ids: string[]): Promise<void> {
    try {
      const index = await this.getIndex()
      await index.deleteMany(ids)
      console.log(`Deleted ${ids.length} documents from Pinecone`)
    } catch (error) {
      console.error('Error deleting documents:', error)
      throw new Error('Failed to delete documents')
    }
  }

  /**
   * Busca documentos por filtro de metadata
   */
  async getDocumentsByName(documentName: string): Promise<VectorDocument[]> {
    try {
      const index = await this.getIndex()

      // Nota: Pinecone requiere un vector de query incluso para búsquedas por metadata
      // Creamos un vector dummy para poder usar el filtro
      const dummyVector = new Array(1536).fill(0)

      const queryResponse = await index.query({
        vector: dummyVector,
        topK: 10000,
        includeMetadata: true,
        includeValues: true,
        filter: {
          documentName: { $eq: documentName }
        }
      })

      return queryResponse.matches.map((match) => ({
        id: match.id,
        content: String(match.metadata?.content || ''),
        embedding: match.values || [],
        metadata: {
          documentName: String(match.metadata?.documentName || ''),
          page: Number(match.metadata?.page || 0),
          chunkIndex: Number(match.metadata?.chunkIndex || 0),
          article: String(match.metadata?.article || '')
        }
      }))
    } catch (error) {
      console.error('Error getting documents by name:', error)
      return []
    }
  }
}

// Singleton instance
export const vectorStore = new PineconeVectorStore()
