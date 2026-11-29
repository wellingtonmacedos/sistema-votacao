"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Loader2, Mic2, Users, Vote } from "lucide-react"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"

type CurrentSession = {
  id: string
  isSpeechRequestsOpen: boolean
  currentVoting: {
    title: string
    isActive: boolean
  } | null
}

type AttendanceData = {
  isAttendanceOpen: boolean
  attendances?: Array<{
    isPresent: boolean
    user: { id: string }
  }>
}

type SpeechRequest = {
  id: string
  userId: string | null
  isApproved: boolean
  hasSpoken: boolean
  isSpeaking: boolean
}

type SessionActionsData = {
  currentSession: CurrentSession | null
  attendance: AttendanceData | null
  speechRequest: SpeechRequest | null
}

type ActionKey = "attendance" | "speech" | null

export function PresidentSessionActions({ userId }: { userId: string }) {
  const router = useRouter()
  const [data, setData] = useState<SessionActionsData>({
    currentSession: null,
    attendance: null,
    speechRequest: null,
  })
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<ActionKey>(null)

  const refresh = useCallback(async () => {
    try {
      const [sessionResponse, attendanceResponse] = await Promise.all([
        fetch("/api/public/current-session", { cache: "no-store" }),
        fetch("/api/public/attendance", { cache: "no-store" }),
      ])

      if (!sessionResponse.ok || !attendanceResponse.ok) {
        throw new Error("Não foi possível atualizar os dados da sessão")
      }

      const [currentSession, attendance] = await Promise.all([
        sessionResponse.json() as Promise<CurrentSession | null>,
        attendanceResponse.json() as Promise<AttendanceData>,
      ])

      let speechRequest: SpeechRequest | null = null
      if (currentSession) {
        const speechResponse = await fetch(
          `/api/speech-request?sessionId=${encodeURIComponent(currentSession.id)}&type=CONSIDERACOES_FINAIS`,
          { cache: "no-store" }
        )
        if (speechResponse.ok) {
          const requests = (await speechResponse.json()) as SpeechRequest[]
          speechRequest = requests.find((request) => request.userId === userId) || null
        }
      }

      setData({ currentSession, attendance, speechRequest })
    } catch (error) {
      console.error("Erro ao atualizar ações da presidência:", error)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void refresh()
    const interval = setInterval(() => void refresh(), 5000)
    return () => clearInterval(interval)
  }, [refresh])

  const handleRegisterPresence = async () => {
    if (!data.currentSession) return

    setActionLoading("attendance")
    try {
      const response = await fetch("/api/attendance/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: data.currentSession.id }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Erro ao registrar presença")

      toast.success("Presença registrada com sucesso")
      await refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao registrar presença")
    } finally {
      setActionLoading(null)
    }
  }

  const handleRequestSpeech = async () => {
    if (!data.currentSession) return

    setActionLoading("speech")
    try {
      const response = await fetch("/api/speech-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: "Considerações Finais",
          type: "CONSIDERACOES_FINAIS",
          sessionId: data.currentSession.id,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Erro ao solicitar fala")

      toast.success("Inscrição para Considerações Finais enviada")
      await refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao solicitar fala")
    } finally {
      setActionLoading(null)
    }
  }

  const currentSession = data.currentSession
  const isAttendanceOpen = Boolean(data.attendance?.isAttendanceOpen)
  const hasRegisteredPresence = Boolean(
    data.attendance?.attendances?.some(
      (attendance) => attendance.user.id === userId && attendance.isPresent
    )
  )
  const isVotingActive = Boolean(currentSession?.currentVoting?.isActive)
  const isSpeechOpen = Boolean(currentSession?.isSpeechRequestsOpen)
  const speechRequest = data.speechRequest

  const speechStatus = speechRequest
    ? speechRequest.isSpeaking
      ? "Você está falando"
      : speechRequest.hasSpoken
        ? "Fala concluída"
        : speechRequest.isApproved
          ? "Inscrição aprovada"
          : "Inscrição enviada"
    : isSpeechOpen
      ? "Solicitar fala"
      : "Inscrições fechadas"

  return (
    <div className="border-t bg-slate-50" aria-label="Ações da sessão para o presidente" aria-live="polite">
      <div className="container mx-auto grid max-w-7xl grid-cols-3 gap-2 px-4 py-2">
        <Button
          type="button"
          variant={isAttendanceOpen && !hasRegisteredPresence ? "default" : "outline"}
          className="h-auto min-h-12 flex-col gap-0.5 whitespace-normal px-2 py-1.5 text-center"
          disabled={loading || !isAttendanceOpen || hasRegisteredPresence || !currentSession || actionLoading !== null}
          onClick={() => void handleRegisterPresence()}
          aria-label={
            hasRegisteredPresence
              ? "Chamada: presença registrada"
              : isAttendanceOpen
                ? "Chamada aberta: registrar presença"
                : "Chamada fechada"
          }
        >
          <span className="flex items-center gap-1 text-xs font-semibold">
            {actionLoading === "attendance" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : hasRegisteredPresence ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Users className="h-3.5 w-3.5" />
            )}
            Chamada
          </span>
          <span className="max-w-full truncate text-[10px] font-normal">
            {loading
              ? "Atualizando..."
              : hasRegisteredPresence
                ? "Presença registrada"
                : isAttendanceOpen
                  ? "Registrar presença"
                  : currentSession
                    ? "Fechada"
                    : "Sem sessão"}
          </span>
        </Button>

        <Button
          type="button"
          variant={isVotingActive ? "default" : "outline"}
          className="h-auto min-h-12 flex-col gap-0.5 whitespace-normal px-2 py-1.5 text-center"
          disabled={loading || !isVotingActive}
          onClick={() => router.push("/votar")}
          aria-label={
            isVotingActive
              ? `Votação ativa: ${currentSession?.currentVoting?.title}. Abrir votação`
              : "Nenhuma votação ativa"
          }
        >
          <span className="flex items-center gap-1 text-xs font-semibold">
            <Vote className="h-3.5 w-3.5" />
            Votação
          </span>
          <span className="max-w-full truncate text-[10px] font-normal">
            {loading
              ? "Atualizando..."
              : isVotingActive
                ? currentSession?.currentVoting?.title
                : "Sem votação ativa"}
          </span>
        </Button>

        <Button
          type="button"
          variant={isSpeechOpen && !speechRequest ? "default" : "outline"}
          className="h-auto min-h-12 flex-col gap-0.5 whitespace-normal px-2 py-1.5 text-center"
          title={`Inscrições para Considerações Finais: ${speechStatus}`}
          disabled={loading || !isSpeechOpen || Boolean(speechRequest) || !currentSession || actionLoading !== null}
          onClick={() => void handleRequestSpeech()}
          aria-label={`Inscrições para Considerações Finais: ${speechStatus}`}
        >
          <span className="flex items-center gap-1 text-xs font-semibold">
            {actionLoading === "speech" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Mic2 className="h-3.5 w-3.5" />
            )}
            Inscrições
          </span>
          <span className="max-w-full truncate text-[10px] font-normal">
            {loading ? "Atualizando..." : speechStatus}
          </span>
        </Button>
      </div>
    </div>
  )
}
