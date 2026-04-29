'use client'

import { Search, FileText, ExternalLink, ChevronRight, Trash2, Menu } from 'lucide-react'
import { QueryResult, HistoryItem } from '@/types'
import { useState } from 'react'
import { cn } from '@/lib/utils'


interface QueryInterfaceProps {
  currentResult: QueryResult | null
  history: HistoryItem[]
  onQuery: (query: string) => void
  onClearHistory: () => void
  isLoading: boolean
  onTogglePanel: () => void
}

export function QueryInterface({
  currentResult,
  history,
  onQuery,
  onClearHistory,
  isLoading,
  onTogglePanel
}: QueryInterfaceProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim() && !isLoading) {
      onQuery(query)
    }
  }

  return (
    <div className="flex-1 h-screen overflow-y-auto bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6 sm:gap-10">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            {/* Botón menú para móviles */}
            <button
              onClick={onTogglePanel}
              className="lg:hidden p-2 hover:bg-surface rounded-sm transition-colors flex-shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6 text-gray-700" />
            </button>

            <div className="flex flex-col gap-2 flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-heading">RAG Chat</h1>
              <p className="text-sm sm:text-base text-gray-700 font-body">
                Chat with your documents using AI
              </p>
            </div>
          </div>
        </div>

        {/* Query Input */}
        <div className="flex flex-col gap-5">
          <h2 className="text-base font-semibold font-heading">Nueva Consulta</h2>
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full px-4 sm:px-6 py-4 sm:py-5 border-2 border-border bg-background rounded-sm hover:border-primary/30 transition-colors">
              <Search className="hidden sm:block w-5 h-5 text-gray-700 flex-shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask anything about your uploaded documents..."
                className="flex-1 text-sm sm:text-base font-body outline-none bg-transparent placeholder:text-gray-400"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!query.trim() || isLoading}
                className="px-6 h-10 sm:h-10 bg-primary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors rounded-sm whitespace-nowrap"
              >
                <span className="text-sm font-medium text-primary-foreground font-heading">
                  {isLoading ? 'Searching...' : 'Ask'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Response Section */}
        {currentResult && (
          <div className="flex flex-col gap-6">
            {/* Response Header with Confidence */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-semibold font-heading">Answer</h2>
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="text-xs sm:text-sm text-gray-700 font-body">Confidence:</span>
                <div className="w-24 sm:w-[140px] h-2.5 bg-surface border border-border relative rounded-full overflow-hidden">
                  <div
                    className="h-full bg-success transition-all duration-300"
                    style={{ width: `${currentResult.confidence}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-success font-heading min-w-[40px] text-right">
                  {currentResult.confidence}%
                </span>
              </div>
            </div>

            {/* Response Card */}
            <div className="p-4 sm:p-6 lg:p-8 border border-border bg-background rounded-sm">
              <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line font-body text-foreground">
                {currentResult.response}
              </p>
            </div>

            {/* Sources Section */}
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-semibold font-heading">
                Sources ({currentResult.sources.length})
              </h3>
              <div className="flex flex-col gap-3">
                {currentResult.sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="flex items-start sm:items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-4 border border-border bg-surface rounded-sm hover:border-primary/30 transition-colors"
                  >
                    <FileText className="w-4 sm:w-5 h-4 sm:h-5 text-primary flex-shrink-0 mt-0.5 sm:mt-0" />
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-medium font-heading break-words">
                        {source.documentName} - {source.article}
                      </h4>
                      <p className="text-xs text-gray-700 font-body">
                        Page {source.page} • Relevance {source.relevance}%
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-primary flex-shrink-0 mt-0.5 sm:mt-0" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold font-heading">Recent Queries</h2>
              <button
                onClick={onClearHistory}
                className="flex items-center gap-2 px-2 sm:px-3 py-1.5 hover:bg-surface rounded-sm transition-colors"
              >
                <Trash2 className="w-4 h-4 text-gray-700" />
                <span className="hidden sm:inline text-sm text-gray-700 font-body">Clear</span>
              </button>
            </div>

            <div className="flex flex-col gap-2 border border-border rounded-sm overflow-hidden">
              {history.map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-start sm:items-center gap-3 sm:gap-5 px-3 sm:px-5 py-3 sm:py-4 hover:bg-surface/50 cursor-pointer transition-colors",
                    idx !== history.length - 1 && "border-b border-border"
                  )}
                  onClick={() => setQuery(item.query)}
                >
                  <div className="flex flex-col gap-1 w-16 sm:w-20 flex-shrink-0">
                    <span className="text-xs sm:text-sm font-semibold font-heading">
                      {new Date(item.timestamp).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    <span className="text-xs text-gray-700 font-body">Today</span>
                  </div>
                  <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                    <h3 className="text-xs sm:text-sm font-medium font-heading break-words">{item.query}</h3>
                    <p className="text-xs text-success font-body">
                      {item.sourcesCount} sources • {item.confidence}%
                    </p>
                  </div>
                  <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5 text-gray-700 flex-shrink-0 mt-0.5 sm:mt-0" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
