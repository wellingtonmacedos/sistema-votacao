"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "react-hot-toast"
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, FileText, Loader2 } from "lucide-react"
import { Header } from "@/components/header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getPhaseLabel } from "@/lib/phase-utils"

type SessionDocument = {
  id: string
  title: string
  type: string
  phase: string
  author: string | null
  content: string
  attachmentName: string | null
  attachmentUrl: string | null
  attachmentMimeType: string | null
  createdAt: string
}

type DocumentsResponse = {
  session: {
    id: string
    title: string
    sessionNumber: string
    date: string
  } | null
  documents: SessionDocument[]
}

type DocumentsApiResponse = DocumentsResponse | { error: string }

export function PresidentDocumentsView() {
  const [data, setData] = useState<DocumentsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedDocumentIds, setExpandedDocumentIds] = useState<Set<string>>(new Set())

  const fetchDocuments = useCallback(async () => {
    try {
      const response = await fetch("/api/president/documents", { cache: "no-store" })
      const result: DocumentsApiResponse = await response.json()

      if (!response.ok || "error" in result) {
        throw new Error(("error" in result && result.error) || "Erro ao carregar documentos")
      }

      setData(result)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar documentos")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDocuments()
    const interval = setInterval(() => void fetchDocuments(), 15000)
    return () => clearInterval(interval)
  }, [fetchDocuments])

  const toggleDocument = (documentId: string) => {
    setExpandedDocumentIds((current) => {
      const next = new Set(current)
      if (next.has(documentId)) {
        next.delete(documentId)
      } else {
        next.add(documentId)
      }
      return next
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Button asChild variant="outline" size="sm" className="mb-3">
              <Link href="/president">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao painel
              </Link>
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">Documentos da Sessão</h1>
            <p className="mt-1 text-gray-600">
              Consulte os documentos vinculados à sessão ativa.
            </p>
          </div>

          {data?.session && (
            <Card className="w-full sm:w-auto">
              <CardContent className="pt-6">
                <p className="font-semibold text-gray-900">{data.session.title}</p>
                <p className="text-sm text-gray-600">
                  {data.session.sessionNumber ? `Sessão ${data.session.sessionNumber} · ` : ""}
                  {new Date(data.session.date).toLocaleDateString("pt-BR")}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              Documentos cadastrados
            </CardTitle>
            {!loading && data?.session && (
              <Badge variant="outline">
                {data.documents.length} documento{data.documents.length === 1 ? "" : "s"}
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-12 text-gray-600">
                <Loader2 className="h-5 w-5 animate-spin" />
                Carregando documentos...
              </div>
            ) : !data?.session ? (
              <div className="py-10 text-center text-gray-600">
                <FileText className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                Nenhuma sessão ativa no momento.
              </div>
            ) : data.documents.length === 0 ? (
              <div className="py-10 text-center text-gray-600">
                <FileText className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <p className="font-medium">Nenhum documento cadastrado nesta sessão.</p>
                <p className="mt-1 text-sm">Os documentos adicionados pelo administrador aparecerão aqui.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {data.documents.map((document) => {
                  const isExpanded = expandedDocumentIds.has(document.id)

                  return (
                    <div key={document.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-medium text-gray-900">
                            {document.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {document.author ? `Autor: ${document.author} · ` : ""}
                            {getPhaseLabel(document.phase)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          <Badge variant="outline" className="text-xs">
                            {document.type}
                          </Badge>
                          {document.content && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => toggleDocument(document.id)}
                              title={isExpanded ? "Ocultar resumo" : "Ler resumo"}
                              aria-label={isExpanded ? "Ocultar resumo" : "Ler resumo"}
                              aria-expanded={isExpanded}
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                          {document.attachmentUrl ? (
                            <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Abrir PDF">
                              <a
                                href={document.attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Abrir PDF: ${document.attachmentName || document.title}`}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : (
                            <span className="text-xs text-gray-400">Sem PDF</span>
                          )}
                        </div>
                      </div>

                      {document.content && isExpanded && (
                        <div className="border-t border-gray-100 bg-gray-50 px-3 py-3 text-sm text-gray-700 whitespace-pre-wrap">
                          {document.content}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
