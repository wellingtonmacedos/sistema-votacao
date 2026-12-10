"use client"

import { useCallback, useEffect, useState } from "react"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { getPhaseLabel } from "@/lib/phase-utils"
import { getDisplayName } from "@/lib/utils"
import {
  Activity,
  CheckCircle2,
  Clock,
  Mic2,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Users,
  Vote
} from "lucide-react"

type VotingProponent = {
  fullName: string
  nickname?: string | null
  photoUrl?: string | null
}

type VotingData = {
  type: "matter" | "document"
  id: string
  title: string
  description?: string
  proponent?: VotingProponent | null
  votes: { yes: number; no: number; abstention: number }
  totalVoters: number
  isActive: boolean
  isSecret?: boolean
}

type SessionData = {
  id: string
  title: string
  sessionNumber: string
  status: string
  currentPhase: string
  isAttendanceOpen: boolean
  isSpeechRequestsOpen: boolean
  currentVoting: VotingData | null
}

type SpeechRequestItem = {
  id: string
  name: string
  party: string
  photoUrl: string | null
  subject: string
  isSpeaking: boolean
  hasSpoken: boolean
  orderIndex: number
  type: string
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?"

export function PresidentSessionMonitor() {
  const [session, setSession] = useState<SessionData | null>(null)
  const [consideracoes, setConsideracoes] = useState<SpeechRequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [sessionResponse, speechResponse] = await Promise.all([
        fetch("/api/public/current-session", { cache: "no-store" }),
        fetch("/api/public/speech-requests", { cache: "no-store" })
      ])

      if (sessionResponse.ok) {
        const sessionData = (await sessionResponse.json()) as SessionData | null
        setSession(sessionData)
      }

      if (speechResponse.ok) {
        const speechData = await speechResponse.json()
        setConsideracoes(speechData.consideracoesFinais ?? [])
      }

      setLastUpdate(new Date())
    } catch (error) {
      console.error("Erro ao acompanhar sessão:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const interval = setInterval(() => void refresh(), 3000)
    return () => clearInterval(interval)
  }, [refresh])

  const voting = session?.currentVoting ?? null
  const totalVotes = voting
    ? voting.votes.yes + voting.votes.no + voting.votes.abstention
    : 0
  const yesPercent = totalVotes > 0 ? Math.round((voting!.votes.yes / totalVotes) * 100) : 0
  const phaseLabel = getPhaseLabel(session?.currentPhase || session?.status)
  const speakingRequest = consideracoes.find((item) => item.isSpeaking)

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1 flex items-center gap-2">
              <Activity className="h-7 w-7 text-blue-600" />
              Acompanhar Sessão
            </h1>
            <p className="text-gray-600">
              Resultado ao vivo das votações e inscrições nas considerações finais
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="bg-green-600 text-white flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              AO VIVO
            </Badge>
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </div>
        </div>

        {!session ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Clock className="h-12 w-12 text-gray-300 mb-4" />
              <p className="text-lg font-medium text-gray-700">Nenhuma sessão ativa no momento</p>
              <p className="text-sm text-gray-500">
                {loading ? "Carregando dados da sessão..." : "Aguarde o início da próxima sessão"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Status da sessão */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-semibold text-gray-900">{session.title}</p>
                      <p className="text-sm text-gray-600">
                        Sessão {session.sessionNumber} · Fase: {phaseLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge className={session.isAttendanceOpen ? "bg-blue-600" : "bg-gray-500"}>
                      {session.isAttendanceOpen ? "Chamada Aberta" : "Chamada Fechada"}
                    </Badge>
                    <Badge className={voting ? "bg-purple-600" : "bg-gray-500"}>
                      {voting ? "Votação em Andamento" : "Sem Votação Ativa"}
                    </Badge>
                  </div>
                </div>
                {lastUpdate && (
                  <p className="mt-3 text-xs text-gray-400">
                    Última atualização: {lastUpdate.toLocaleTimeString("pt-BR")}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Resultado da votação ao vivo */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Vote className="h-5 w-5 text-purple-600" />
                  Resultado da Votação
                  {voting?.isSecret && (
                    <Badge variant="outline" className="border-purple-300 text-purple-700">
                      Voto Secreto
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {voting ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-lg font-semibold text-gray-900 break-words">{voting.title}</p>
                      <p className="text-sm text-gray-500">
                        {voting.type === "matter" ? "Matéria" : "Documento"} em votação
                        {voting.proponent?.fullName
                          ? ` · Proponente: ${getDisplayName(voting.proponent)}`
                          : ""}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-green-700">
                          <ThumbsUp className="h-4 w-4" />
                          <span className="text-xs font-semibold uppercase">Favoráveis</span>
                        </div>
                        <p className="mt-1 text-3xl font-bold text-green-700">{voting.votes.yes}</p>
                      </div>
                      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-red-700">
                          <ThumbsDown className="h-4 w-4" />
                          <span className="text-xs font-semibold uppercase">Contrários</span>
                        </div>
                        <p className="mt-1 text-3xl font-bold text-red-700">{voting.votes.no}</p>
                      </div>
                      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-gray-600">
                          <span className="text-xs font-semibold uppercase">Abstenções</span>
                        </div>
                        <p className="mt-1 text-3xl font-bold text-gray-700">{voting.votes.abstention}</p>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-sm text-gray-600">
                        <span>Aprovação parcial</span>
                        <span className="font-semibold text-gray-900">{yesPercent}%</span>
                      </div>
                      <Progress value={yesPercent} className="h-3" />
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Vote className="h-4 w-4" />
                        Votos registrados: <strong className="text-gray-900">{totalVotes}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        Presentes: <strong className="text-gray-900">{voting.totalVoters}</strong>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-center text-gray-500">
                    <Vote className="h-10 w-10 text-gray-300 mb-3" />
                    <p className="text-sm">Nenhuma votação em andamento no momento.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Inscrições nas considerações finais */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mic2 className="h-5 w-5 text-green-600" />
                  Inscrições — Considerações Finais
                  <Badge variant="secondary">{consideracoes.length}</Badge>
                  {session.isSpeechRequestsOpen && (
                    <Badge className="bg-green-600 text-white">INSCRIÇÕES ABERTAS</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {consideracoes.length > 0 ? (
                  <ul className="space-y-2">
                    {consideracoes.map((item) => (
                      <li
                        key={item.id}
                        className={`flex items-center gap-3 rounded-lg border p-3 ${
                          item.isSpeaking
                            ? "border-green-400 bg-green-50"
                            : item.hasSpoken
                              ? "border-gray-200 bg-gray-50"
                              : "border-gray-200 bg-white"
                        }`}
                      >
                        <Badge
                          variant="outline"
                          className="h-7 w-7 shrink-0 justify-center rounded-full p-0 text-xs font-bold"
                        >
                          {item.orderIndex}
                        </Badge>

                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-gray-200">
                          {item.photoUrl ? (
                            <img
                              src={item.photoUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none"
                                const fallback = e.currentTarget
                                  .nextElementSibling as HTMLElement | null
                                if (fallback) fallback.style.display = "flex"
                              }}
                            />
                          ) : null}
                          <div
                            className={`h-full w-full items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white ${
                              item.photoUrl ? "hidden" : "flex"
                            }`}
                          >
                            {getInitials(item.name)}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-gray-900">{item.name}</p>
                          <p className="truncate text-xs text-gray-500">
                            {item.party}
                            {item.subject ? ` · ${item.subject}` : ""}
                          </p>
                        </div>

                        {item.isSpeaking ? (
                          <Badge className="bg-green-600 text-white flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                            Falando
                          </Badge>
                        ) : item.hasSpoken ? (
                          <Badge variant="outline">Concluído</Badge>
                        ) : (
                          <Badge variant="secondary">Aguardando</Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-center text-gray-500">
                    <Mic2 className="h-10 w-10 text-gray-300 mb-3" />
                    <p className="text-sm">
                      {session.isSpeechRequestsOpen
                        ? "Nenhuma inscrição aprovada até o momento."
                        : "As inscrições para as considerações finais não estão abertas."}
                    </p>
                  </div>
                )}
                {speakingRequest && (
                  <p className="mt-3 text-xs text-gray-500">
                    No momento, com a palavra:{" "}
                    <strong className="text-gray-700">{speakingRequest.name}</strong>
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
