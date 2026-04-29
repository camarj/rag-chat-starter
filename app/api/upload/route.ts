import { NextRequest, NextResponse } from 'next/server'
import { processPDF } from '@/lib/pdf-processor'
import { generateEmbeddings } from '@/lib/embeddings'
import { vectorStore } from '@/lib/vector-store'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      )
    }

    const results = []

    for (const file of files) {
      if (!file.name.endsWith('.pdf')) {
        results.push({
          fileName: file.name,
          success: false,
          error: 'Only PDF files are supported'
        })
        continue
      }

      try {
        // Convertir a Buffer
        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        // Procesar PDF (extrae texto, cuenta páginas y genera chunks)
        const { chunks, pages } = await processPDF(buffer)

        // Generar embeddings
        const embeddings = await generateEmbeddings(chunks.map(c => c.content))

        // Guardar en vector store
        const documents = chunks.map((chunk, idx) => ({
          id: `${file.name}-chunk-${idx}`,
          content: chunk.content,
          embedding: embeddings[idx],
          metadata: {
            documentName: file.name.replace('.pdf', ''),
            page: chunk.page + 1,
            chunkIndex: chunk.chunkIndex,
            article: `Art. ${chunk.chunkIndex + 1}`
          }
        }))

        await vectorStore.addDocuments(documents)

        results.push({
          fileName: file.name,
          success: true,
          chunksCreated: chunks.length,
          pages
        })
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error)
        results.push({
          fileName: file.name,
          success: false,
          error: 'Failed to process PDF'
        })
      }
    }

    const totalChunks = await vectorStore.getDocumentCount()

    return NextResponse.json({
      success: true,
      results,
      totalChunks
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
