# rag-chat-starter

> Next.js starter kit for RAG (Retrieval-Augmented Generation) chat with your documents. Upload PDFs, ask questions, get cited answers.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

## Stack

- **Framework:** Next.js 16 (App Router)
- **AI:** Vercel AI SDK + Claude Sonnet
- **Embeddings:** OpenAI text-embedding-3-small
- **Vector DB:** Pinecone
- **PDF parsing:** unpdf
- **UI:** shadcn/ui + Tailwind CSS

## Features

- 📄 **Drag & drop PDF upload** — chunking automático con overlap
- 🔍 **Semantic search** — embeddings + Pinecone similarity search
- 💬 **Streaming chat** — respuestas palabra por palabra con Claude
- 📚 **Cited sources** — cada respuesta muestra qué documentos y páginas usó
- 📊 **Confidence score** — barra de confianza basada en similitud de los chunks
- 📱 **Responsive** — panel lateral en desktop, drawer en móvil

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/camarj/rag-chat-starter.git
cd rag-chat-starter
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```bash
OPENAI_API_KEY=sk-proj-...
ANTHROPIC_API_KEY=sk-ant-api03-...
PINECONE_API_KEY=pcsk-...
PINECONE_INDEX=rag-chat-starter
```

### 3. Create Pinecone index

1. Ve a [Pinecone Console](https://app.pinecone.io)
2. Crea un índice:
   - **Name:** `rag-chat-starter` (o el que pusiste en `PINECONE_INDEX`)
   - **Dimensions:** `1536`
   - **Metric:** `cosine`
3. Copia tu API key a `.env.local`

### 4. Run

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Usage

1. **Sube PDFs** arrastrándolos al panel lateral o haciendo click
2. **Espera** a que se indexen (se muestra el progreso)
3. **Pregunta** en el chat sobre el contenido de tus documentos
4. **Revisa las fuentes** citadas debajo de cada respuesta

## Customize

### Cambiar el comportamiento del asistente

Edita la variable `SYSTEM_PROMPT` en `.env.local`:

```bash
SYSTEM_PROMPT="You are a legal assistant specialized in contract law."
```

### Cambiar el modelo de Claude

En `app/api/chat/route.ts`, cambia el modelo:

```typescript
const result = streamText({
  model: anthropic('claude-sonnet-4-20250514'),
  // ...
})
```

## Architecture

```
PDF Upload → Chunking (1500 chars + overlap)
                ↓
        OpenAI Embeddings
                ↓
         Pinecone Vector DB
                ↓
User Query → Embedding → Similarity Search → Top K chunks
                ↓
         Claude + RAG Prompt → Streaming response
                ↓
         Sources + Confidence in UI
```

## License

MIT © [Raúl Camacho](https://github.com/camarj)
