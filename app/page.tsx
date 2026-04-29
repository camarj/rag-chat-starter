'use client'

import { useState } from 'react'
import { KnowledgePanel } from '@/components/knowledge-panel'
import { QueryInterface } from '@/components/query-interface'
import { Document, QueryResult, HistoryItem, Stats } from '@/types'

export default function Home() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [isPanelOpen, setIsPanelOpen] = useState(false)

  const [stats, setStats] = useState<Stats>({
    queriesToday: 0,
    avgPrecision: 0,
    chunksIndexed: 0
  })

  const [currentResult, setCurrentResult] = useState<QueryResult | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  const [isLoading, setIsLoading] = useState(false)

  const handleUpload = async (files: FileList) => {
    const formData = new FormData()
    Array.from(files).forEach(file => {
      formData.append('files', file)
    })

    try {
      const newDocs: Document[] = Array.from(files).map((file, idx) => ({
        id: `upload-${Date.now()}-${idx}`,
        name: file.name.replace('.pdf', ''),
        pages: 0,
        status: 'processing',
        uploadedAt: new Date()
      }))
      setDocuments(prev => [...prev, ...newDocs])

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (data.success) {
        setDocuments(prev =>
          prev.map(doc => {
            const result = data.results.find((r: { fileName: string; success: boolean; pages: number }) => r.fileName === doc.name + '.pdf')
            if (result && result.success) {
              return { ...doc, status: 'indexed', pages: result.pages }
            }
            return doc
          })
        )

        setStats(prev => ({ ...prev, chunksIndexed: data.totalChunks }))
      }
    } catch (error) {
      console.error('Upload error:', error)
      setDocuments(prev =>
        prev.map(doc => (doc.status === 'processing' ? { ...doc, status: 'error' as const } : doc))
      )
    }
  }

  const handleQuery = async (query: string) => {
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      })

      if (!response.ok) throw new Error('Failed to get response')

      const confidence = parseInt(response.headers.get('X-Confidence') || '0')
      const sourcesHeader = response.headers.get('X-Sources')
      // Decodificar base64 de las fuentes (contienen caracteres Unicode)
      const sources = sourcesHeader ? JSON.parse(atob(sourcesHeader)) : []

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          fullResponse += chunk

          setCurrentResult({
            query,
            response: fullResponse.replace(/^0:/, '').replace(/\n0:/g, ''),
            confidence,
            sources: sources.map((s: { documentName: string; article: string; page: number; relevance: number; content: string }) => ({
              documentName: s.documentName,
              article: s.article,
              page: s.page,
              relevance: s.relevance,
              content: s.content
            })),
            timestamp: new Date()
          })
        }
      }

      const newHistoryItem: HistoryItem = {
        id: `history-${Date.now()}`,
        query,
        confidence,
        sourcesCount: sources.length,
        timestamp: new Date()
      }
      setHistory(prev => [newHistoryItem, ...prev])

      setStats(prev => ({
        ...prev,
        queriesToday: prev.queriesToday + 1,
        avgPrecision: prev.queriesToday === 0
          ? confidence
          : Math.round(((prev.avgPrecision * prev.queriesToday) + confidence) / (prev.queriesToday + 1))
      }))
    } catch (error) {
      console.error('Query error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearHistory = () => {
    setHistory([])
  }

  return (
    <div className="flex flex-col lg:flex-row h-screen">
      <KnowledgePanel
        documents={documents}
        stats={stats}
        onUpload={handleUpload}
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
      />
      <QueryInterface
        currentResult={currentResult}
        history={history}
        onQuery={handleQuery}
        onClearHistory={handleClearHistory}
        isLoading={isLoading}
        onTogglePanel={() => setIsPanelOpen(!isPanelOpen)}
      />
    </div>
  )
}
