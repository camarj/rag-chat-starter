export interface Document {
  id: string
  name: string
  pages: number
  status: 'indexed' | 'processing' | 'error'
  uploadedAt: Date
}

export interface Source {
  documentName: string
  article: string
  page: number
  relevance: number
  content: string
}

export interface QueryResult {
  query: string
  response: string
  confidence: number
  sources: Source[]
  timestamp: Date
}

export interface HistoryItem {
  id: string
  query: string
  confidence: number
  sourcesCount: number
  timestamp: Date
}

export interface Stats {
  queriesToday: number
  avgPrecision: number
  chunksIndexed: number
}
