'use client'

import { FileText, Upload, Loader, X } from 'lucide-react'
import { Document, Stats } from '@/types'
import { cn } from '@/lib/utils'

interface KnowledgePanelProps {
  documents: Document[]
  stats: Stats
  onUpload: (files: FileList) => void
  isOpen: boolean
  onClose: () => void
}

export function KnowledgePanel({ documents, stats, onUpload, isOpen, onClose }: KnowledgePanelProps) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files) {
      onUpload(e.dataTransfer.files)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  return (
    <>
      {/* Backdrop para móviles */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className={cn(
          "fixed lg:relative inset-y-0 left-0 z-50 lg:z-auto",
          "w-full sm:w-[380px] lg:w-[380px]",
          "h-screen bg-surface border-r border-border flex flex-col overflow-hidden",
          "transform transition-transform duration-300 ease-in-out lg:transform-none",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
      {/* Header */}
      <div className="flex flex-col gap-3 p-4 sm:p-6 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary flex items-center justify-center rounded-sm">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-semibold font-heading">Documents</h1>
          </div>
          {/* Close button for mobile */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 hover:bg-background rounded-sm transition-colors"
            aria-label="Close panel"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        </div>
        <p className="text-sm text-gray-700 font-body">Knowledge Base</p>
      </div>

      {/* Upload Section */}
      <div className="flex flex-col gap-4 px-4 sm:px-6 pb-4">
        <label
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="w-full h-[140px] border-2 border-primary border-dashed bg-background flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-surface/50 transition-colors rounded-sm"
        >
          <input
            type="file"
            multiple
            accept=".pdf"
            onChange={(e) => e.target.files && onUpload(e.target.files)}
            className="hidden"
          />
          <Upload className="w-7 h-7 text-primary" />
          <span className="text-sm font-medium text-primary font-heading">
            Drop PDFs here
          </span>
          <span className="text-xs text-gray-700 font-body">
            or click to browse
          </span>
        </label>
      </div>

      {/* Documents List */}
      <div className="flex flex-col gap-4 px-4 sm:px-6 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-surface py-2">
          <h2 className="text-sm font-semibold font-heading">Active Documents</h2>
          <div className="w-7 h-7 bg-primary flex items-center justify-center rounded-sm">
            <span className="text-xs font-medium text-primary-foreground font-heading">
              {documents.length}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 pb-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex gap-3 p-4 border border-border bg-background rounded-sm hover:border-primary/30 transition-colors"
            >
              <div
                className={cn(
                  'w-10 h-10 flex items-center justify-center flex-shrink-0 rounded-sm',
                  doc.status === 'indexed' ? 'bg-primary' : 'bg-gray-700'
                )}
              >
                {doc.status === 'processing' ? (
                  <Loader className="w-5 h-5 text-primary-foreground animate-spin" />
                ) : (
                  <FileText className="w-5 h-5 text-primary-foreground" />
                )}
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <h3 className="text-sm font-medium font-heading truncate">{doc.name}</h3>
                <p
                  className={cn(
                    'text-xs font-body',
                    doc.status === 'indexed' ? 'text-success' : 'text-gray-700'
                  )}
                >
                  {doc.pages} pages •{' '}
                  {doc.status === 'indexed' ? 'Indexed' : 'Processing...'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-auto flex flex-col gap-4 p-4 sm:p-6 border-t border-border bg-background">
        <h3 className="text-sm font-semibold font-heading">Stats</h3>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-700 font-body">Queries today</span>
            <span className="text-base font-semibold text-primary font-heading">
              {stats.queriesToday}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-700 font-body">Avg. precision</span>
            <span className="text-base font-semibold text-success font-heading">
              {stats.avgPrecision}%
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-700 font-body">Chunks indexed</span>
            <span className="text-base font-semibold text-primary font-heading">
              {stats.chunksIndexed.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
      </div>
    </>
  )
}
