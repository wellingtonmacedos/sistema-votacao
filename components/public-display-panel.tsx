
"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import { Clock, Users, FileText, Vote, User, BookOpen, Mic, CheckCircle, Lock } from "lucide-react"
import { getDisplayName } from "@/lib/utils"

const SHOW_CONSIDERACOES_FINAIS_SPEAKER_CARD: boolean = false

interface SessionData {
  id: string
  title: string
  sessionNumber: string
  date: string
  status: string
  currentVoting?: {
    type: 'matter' | 'document'
    id: string
    title: string
    description: string
    documentType?: string
    author?: string
    proponent?: ProponentData | null
    votes: {
      yes: number
      no: number
      abstention: number
    }
    totalVoters: number
    isSecret?: boolean
    isActive: boolean
  }
  timer?: {
    isActive: boolean
    timeRemaining: number
    phase: string
  }
}

interface CurrentSpeakerData {
  id: string
  subject: string
  user: {
    id: string
    fullName: string
    nickname?: string | null
  }
  legislativeProcesses: Array<{
    id: string
    number: string
    title: string
    description: string
    type: string
    status: string
  }>
}

interface AttendanceData {
  sessionId: string
  isAttendanceOpen: boolean
  attendanceStartedAt: string | null
  attendanceEndedAt: string | null
  quorum: number
  attendances: Array<{
    id: string
    isPresent: boolean
    arrivedAt: string | null
    absenceJustification: string | null
    absenceJustifiedAt: string | null
    user: {
      id: string
      fullName: string
      nickname?: string | null
      role: string
      photoUrl: string | null
      party: string | null
      partyLogoUrl: string | null
    }
  }>
  presentCount: number
  totalCount: number
  hasQuorum: boolean
}

interface SpeechRequestData {
  id: string
  name: string
  party: string
  partyLogoUrl?: string | null
  photoUrl?: string | null
  profession: string | null
  subject: string
  isSpeaking: boolean
  hasSpoken: boolean
  timeLimit: number | null
  startedAt: string | null
  endedAt: string | null
  orderIndex: number
}

interface ProponentData {
  fullName: string
  nickname?: string | null
  photoUrl: string | null
}

interface ReadingDocumentData {
  id: string
  title: string
  type: string
  content: string
  author?: string | null
  proponent?: ProponentData | null
  creator?: ProponentData | null
}

const getInitials = (fullName: string) =>
  fullName
    .split(' ')
    .filter(Boolean)
    .map((name) => name[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function ProponentInfo({
  proponent,
  compact = false
}: {
  proponent?: ProponentData | null
  compact?: boolean
}) {
  if (!proponent?.fullName) return null

  if (compact) {
    return (
      <span className="text-xs text-white/70">
        Proponente: <span className="font-medium text-white/90">{getDisplayName(proponent)}</span>
      </span>
    )
  }

  return (
    <div className="inline-flex max-w-full items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm">
      <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full ring-2 ring-white/15">
        {proponent.photoUrl ? (
          <img
            src={proponent.photoUrl}
            alt={getDisplayName(proponent)}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              const fallback = e.currentTarget.nextElementSibling as HTMLElement | null
              if (fallback) fallback.style.display = 'flex'
            }}
          />
        ) : null}
        <div className={`h-full w-full items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white ${proponent.photoUrl ? 'hidden' : 'flex'}`}>
          {getInitials(getDisplayName(proponent))}
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/50">Proponente</div>
        <div className="truncate text-sm font-semibold text-white">{getDisplayName(proponent)}</div>
      </div>
    </div>
  )
}

export function PublicDisplayPanel() {
  const [sessionData, setSessionData] = useState<SessionData | null>(null)
  const [currentSpeaker, setCurrentSpeaker] = useState<CurrentSpeakerData | null>(null)
  const [attendanceData, setAttendanceData] = useState<AttendanceData | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [scrollPosition, setScrollPosition] = useState(0)
  const [votingVotes, setVotingVotes] = useState<any[]>([])
  const [votingResult, setVotingResult] = useState<any>(null)
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date())
  const [isUpdating, setIsUpdating] = useState(false)
  const [readingDocument, setReadingDocument] = useState<ReadingDocumentData | null>(null)
  const [speechRequests, setSpeechRequests] = useState<SpeechRequestData[]>([])
  const [consideracoesFinais, setConsideracoesFinais] = useState<SpeechRequestData[]>([])
  const [tribunaLivre, setTribunaLivre] = useState<SpeechRequestData[]>([])
  const [isSpeechRequestsOpen, setIsSpeechRequestsOpen] = useState(false)

  // Atualizar horário
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Buscar dados da sessão
  useEffect(() => {
    const fetchSessionData = async () => {
      setIsUpdating(true)
      try {
        // Buscar dados da sessão primeiro
        const response = await fetch('/api/public/current-session')
        if (response.ok) {
          const data = await response.json()
          setSessionData(data)

          // Se há votação ativa, buscar votos individuais imediatamente
          if (data && data.currentVoting && data.currentVoting.isActive && !data.currentVoting.isSecret) {
            const votesResponse = await fetch(
              `/api/vote?type=${data.currentVoting.type}&itemId=${data.currentVoting.id}`
            )
            if (votesResponse.ok) {
              const votesData = await votesResponse.json()
              setVotingVotes(votesData.votes || [])
            }
          } else {
            setVotingVotes([])
          }
        }

        // Buscar demais dados em paralelo para otimizar
        const [speakerResponse, attendanceResponse, resultResponse, documentResponse, speechRequestsResponse] = await Promise.all([
          fetch('/api/public/current-speaking'),
          fetch('/api/public/attendance'),
          fetch('/api/admin/show-result'),
          fetch('/api/public/reading-document'),
          fetch('/api/public/speech-requests')
        ])

        // Processar resposta do speaker
        if (speakerResponse.ok) {
          const speakerData = await speakerResponse.json()
          setCurrentSpeaker(speakerData)
        } else {
          setCurrentSpeaker(null)
        }

        // Processar resposta da presença
        if (attendanceResponse.ok) {
          const attendanceData = await attendanceResponse.json()
          setAttendanceData(attendanceData)
        } else {
          setAttendanceData(null)
        }

        // Processar resposta do resultado
        if (resultResponse.ok) {
          const resultData = await resultResponse.json()
          setVotingResult(resultData.result)
        }

        // Processar resposta do documento sendo lido
        if (documentResponse.ok) {
          const documentData = await documentResponse.json()
          // Garantir que null seja tratado corretamente
          if (documentData.document) {
            setReadingDocument(documentData.document)
          } else {
            setReadingDocument(null)
          }
        } else {
          setReadingDocument(null)
        }

        // Processar resposta das inscrições de fala
        if (speechRequestsResponse.ok) {
          const speechRequestsData = await speechRequestsResponse.json()
          setSpeechRequests(speechRequestsData.speechRequests || [])
          setConsideracoesFinais(speechRequestsData.consideracoesFinais || [])
          setTribunaLivre(speechRequestsData.tribunaLivre || [])
          setIsSpeechRequestsOpen(speechRequestsData.isSpeechRequestsOpen || false)
        } else {
          setSpeechRequests([])
          setConsideracoesFinais([])
          setTribunaLivre([])
          setIsSpeechRequestsOpen(false)
        }
        
        // Atualizar timestamp da última atualização
        setLastUpdateTime(new Date())
      } catch (error) {
        console.error('Erro ao buscar dados da sessão:', error)
      } finally {
        setIsUpdating(false)
      }
    }

    // Fazer a primeira busca imediatamente
    fetchSessionData()
    
    // Sistema de polling fixo para garantir atualizações consistentes
    const intervalId = setInterval(fetchSessionData, 2000) // atualiza a cada 2 segundos
    
    return () => {
      clearInterval(intervalId)
    }
  }, [])

  // Auto scroll para documentos - resetar posição quando documento muda
  useEffect(() => {
    if (!readingDocument) {
      setScrollPosition(0)
      return
    }

    // Resetar scroll quando novo documento é exibido
    setScrollPosition(0)

    // Pausa no topo antes de iniciar a rolagem, para dar tempo de ler o início do texto
    let interval: ReturnType<typeof setInterval> | undefined
    const startDelay = setTimeout(() => {
      interval = setInterval(() => {
        setScrollPosition(prev => prev + 0.3) // Rolagem mais lenta e suave
      }, 50)
    }, 3000) // 3 segundos de pausa no topo

    return () => {
      clearTimeout(startDelay)
      if (interval) clearInterval(interval)
    }
  }, [readingDocument?.id])

  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      PEQUENO_EXPEDIENTE: { label: "PEQUENO EXPEDIENTE", color: "bg-blue-500" },
      GRANDE_EXPEDIENTE: { label: "GRANDE EXPEDIENTE", color: "bg-green-500" },
      ORDEM_DO_DIA: { label: "ORDEM DO DIA", color: "bg-red-500" },
      CONSIDERACOES_FINAIS: { label: "CONSIDERAÇÕES FINAIS", color: "bg-purple-500" },
      TRIBUNA_LIVE: { label: "TRIBUNA LIVRE", color: "bg-yellow-500" },
      CLOSED: { label: "SESSÃO ENCERRADA", color: "bg-gray-500" }
    }
    return statusMap[status] || { label: status, color: "bg-gray-500" }
  }

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (!sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white mx-auto mb-8"></div>
          <h2 className="text-3xl font-bold mb-4">Carregando Painel Público</h2>
          <p className="text-xl opacity-80">Aguardando dados da sessão...</p>
        </div>
      </div>
    )
  }

  const statusInfo = getStatusDisplay(sessionData.status)
  const consideracoesFinaisSpeaking = consideracoesFinais.filter((request) => request.isSpeaking)
  const hasActiveConsideracoesSpeaker = consideracoesFinaisSpeaking.length > 0
  const consideracoesFinaisVisible = hasActiveConsideracoesSpeaker ? consideracoesFinaisSpeaking : consideracoesFinais
  // O proponente é definido pela API a partir do autor do documento.
  // Não usamos o criador do registro como fallback, pois o cadastro é feito
  // pelo administrador e ele não deve aparecer como proponente.
  const readingDocumentProponent = readingDocument?.proponent ?? null
  const isVotingView = Boolean(sessionData.currentVoting?.isActive)
  const isSecretVote = Boolean(sessionData.currentVoting?.isSecret)
  const hasAttendanceSidebar = Boolean(
    attendanceData?.isAttendanceOpen &&
    (sessionData.currentVoting?.isActive ||
      sessionData.status === 'CONSIDERACOES_FINAIS' ||
      consideracoesFinais.some((request) => request.isSpeaking) ||
      tribunaLivre.some((request) => request.isSpeaking))
  )
  const hasSidebarContent = !isSecretVote && Boolean(
    (sessionData.currentVoting && !sessionData.currentVoting.isActive) ||
      sessionData.timer?.isActive ||
      hasAttendanceSidebar
  )
  const mainContentSpan = hasSidebarContent
    ? 'min-[900px]:col-span-2'
    : 'min-[900px]:col-span-3'
  const totalVotesCast = sessionData.currentVoting
    ? sessionData.currentVoting.votes.yes +
      sessionData.currentVoting.votes.no +
      sessionData.currentVoting.votes.abstention
    : 0
  const isVotingResultView = Boolean(votingResult && !sessionData.currentVoting?.isActive)
  const isAttendanceOnlyView = Boolean(
    attendanceData?.isAttendanceOpen &&
      !isVotingView &&
      !readingDocument &&
      sessionData.status !== 'CONSIDERACOES_FINAIS' &&
      !consideracoesFinais.some((request) => request.isSpeaking) &&
      !tribunaLivre.some((request) => request.isSpeaking)
  )

  // Se não houver sessão ativa
  if (!sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white flex items-center justify-center">
        <div className="text-center">
          <Clock className="h-24 w-24 mx-auto mb-6 text-white/50 animate-pulse" />
          <h1 className="text-4xl font-bold mb-4">CÂMARA DE VEREADORES</h1>
          <p className="text-2xl text-white/80 mb-2">Nenhuma sessão ativa no momento</p>
          <p className="text-lg text-white/60">Aguarde o início da próxima sessão</p>
          <div className="mt-8 text-5xl font-mono font-bold text-white/40">
            {currentTime.toLocaleTimeString('pt-BR')}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white ${
      isVotingView || isAttendanceOnlyView
        ? 'min-[900px]:flex min-[900px]:h-screen min-[900px]:min-h-0 min-[900px]:flex-col min-[900px]:overflow-hidden'
        : ''
    }`}>
      {/* Header compacto */}
      <header className="shrink-0 border-b border-white/20 bg-black/30 px-4 py-2.5 backdrop-blur-sm sm:px-6 2xl:px-10 2xl:py-3.5 min-[1920px]:px-14 min-[1920px]:py-4">
        <div className="flex items-center justify-between gap-4">
          {/* Título e sessão */}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold sm:text-2xl 2xl:text-3xl min-[1920px]:text-4xl">
              CÂMARA DE VEREADORES
            </h1>
            <p className="truncate text-sm opacity-90 sm:text-base 2xl:text-lg min-[1920px]:text-xl">
              {sessionData.title} - {new Date(sessionData.date).toLocaleDateString('pt-BR')}
            </p>
          </div>

          {/* Relógio, status e indicador ao vivo (em linha única) */}
          <div className="flex shrink-0 items-center gap-3 2xl:gap-4 min-[1920px]:gap-5">
            <div className="font-mono text-2xl font-bold sm:text-3xl 2xl:text-4xl min-[1920px]:text-5xl">
              {currentTime.toLocaleTimeString('pt-BR')}
            </div>
            <Badge className={`border-0 px-3 py-1 text-sm text-white 2xl:px-4 2xl:py-1.5 2xl:text-base min-[1920px]:text-lg ${statusInfo.color}`}>
              {statusInfo.label}
            </Badge>
            <div className="flex items-center gap-2 rounded-lg bg-black/20 px-3 py-1.5 backdrop-blur-sm 2xl:gap-3 2xl:px-4 2xl:py-2" title={`Última atualização: ${lastUpdateTime.toLocaleTimeString('pt-BR')}`}>
              <div className={`h-2 w-2 rounded-full transition-all duration-300 2xl:h-3 2xl:w-3 ${
                isUpdating ? 'bg-green-400 animate-pulse' : 'bg-green-500'
              }`}></div>
              <span className="text-xs font-medium text-white/80 2xl:text-base min-[1920px]:text-lg">
                {isUpdating ? 'ATUALIZANDO' : 'AO VIVO'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className={`grid grid-cols-1 gap-6 ${readingDocument ? 'p-3 min-[900px]:p-4' : 'p-6'} min-[900px]:grid-cols-3 ${
        isVotingView || isAttendanceOnlyView
          ? 'min-[900px]:grid-rows-1 min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:overflow-hidden'
          : isVotingResultView
            ? 'min-h-[calc(100vh-100px)] min-[1536px]:min-h-[calc(100vh-115px)] min-[1920px]:min-h-[calc(100vh-125px)]'
          : 'h-[calc(100vh-100px)] min-[1536px]:h-[calc(100vh-115px)] min-[1920px]:h-[calc(100vh-125px)]'
      } 2xl:gap-8 ${readingDocument ? '2xl:p-5' : '2xl:p-8'} min-[1920px]:gap-10 ${readingDocument ? 'min-[1920px]:p-6' : 'min-[1920px]:p-10'}`}>
        {/* Lista de Presença - Quando a chamada estiver aberta E não houver outro conteúdo prioritário */}
        {attendanceData && attendanceData.isAttendanceOpen && 
         !((sessionData.currentVoting && sessionData.currentVoting.isActive) || 
           readingDocument || 
           (sessionData.status === 'CONSIDERACOES_FINAIS') || 
           consideracoesFinais.some(r => r.isSpeaking) || 
           tribunaLivre.some(r => r.isSpeaking)) && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan} min-[900px]:flex min-[900px]:h-full min-[900px]:min-h-0 min-[900px]:flex-col min-[900px]:overflow-hidden`}>
            <CardContent className="h-full px-3 pb-3 pt-2 min-[900px]:flex min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:flex-col">
              {/* Header compacto */}
              <div className="relative mb-2 shrink-0">
                <div className="flex items-center justify-between gap-4">
                  {/* Título */}
                  <div className="flex items-center">
                    <Users className="mr-1.5 h-5 w-5 text-emerald-400 2xl:h-7 2xl:w-7" />
                    <h3 className="text-lg font-bold text-white 2xl:text-2xl min-[1920px]:text-3xl">CHAMADA DE PRESENÇA</h3>
                  </div>
                  
                  {/* Status do quórum compacto */}
                  <div className="flex items-center gap-2">
                    <div className={`inline-flex items-center rounded-full px-2.5 py-1 font-bold text-xs text-white shadow-lg 2xl:px-4 2xl:py-2 2xl:text-base min-[1920px]:text-lg ${
                      attendanceData.hasQuorum 
                        ? 'bg-gradient-to-r from-emerald-500 to-green-600' 
                        : 'bg-gradient-to-r from-red-500 to-rose-600'
                    }`}>
                      <div className={`mr-1.5 h-2 w-2 rounded-full ${
                        attendanceData.hasQuorum ? 'bg-white animate-pulse' : 'bg-white/80'
                      }`}></div>
                      {attendanceData.hasQuorum ? '✅ QUÓRUM' : '⏳ AGUARDANDO'}
                    </div>
                    
                    {/* Contador */}
                    <div className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 2xl:px-4 2xl:py-2">
                      <span className="text-base font-bold text-white 2xl:text-xl min-[1920px]:text-2xl">{attendanceData.presentCount}</span>
                      <span className="text-sm text-white/70 2xl:text-lg"> / {attendanceData.totalCount}</span>
                    </div>
                  </div>
                </div>
                
                {/* Barra de progresso compacta */}
                <div className="mt-1.5 2xl:mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/20 2xl:h-2.5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        attendanceData.hasQuorum 
                          ? 'bg-gradient-to-r from-emerald-400 to-green-500' 
                          : 'bg-gradient-to-r from-blue-400 to-indigo-500'
                      }`}
                      style={{
                        width: `${Math.min((attendanceData.presentCount / attendanceData.quorum) * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Grid horizontal inspirado nos cards da votação */}
              <div className="h-[calc(100vh-300px)] min-h-[220px] overflow-y-auto min-[900px]:h-auto min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:overflow-hidden">
                <div className="grid grid-cols-1 gap-2 p-1 min-[560px]:grid-cols-2 min-[900px]:h-full min-[900px]:grid-cols-3 min-[900px]:auto-rows-fr 2xl:gap-3 2xl:p-2">
                  {attendanceData.attendances.map((attendance) => {
                  const attendanceState = attendance.isPresent
                    ? {
                        card: 'from-emerald-500/30 via-green-500/20 to-teal-500/15 border-emerald-400/40',
                        stripe: 'bg-emerald-400',
                        avatar: 'bg-emerald-600 ring-2 ring-emerald-300/50',
                        badge: 'bg-green-600',
                        label: 'PRESENTE',
                        icon: '✓',
                        detail: 'text-emerald-300'
                      }
                    : attendance.absenceJustification
                      ? {
                          card: 'from-amber-500/30 via-yellow-500/20 to-orange-500/15 border-amber-400/40',
                          stripe: 'bg-amber-400',
                          avatar: 'bg-amber-600 ring-2 ring-amber-300/50',
                          badge: 'bg-amber-600',
                          label: 'JUSTIFICADA',
                          icon: '!',
                          detail: 'text-amber-200'
                        }
                      : {
                          card: 'from-slate-600/20 via-gray-500/15 to-slate-500/10 border-gray-400/30',
                          stripe: 'bg-gray-400',
                          avatar: 'bg-slate-600 ring-2 ring-white/20 grayscale',
                          badge: 'bg-slate-600',
                          label: 'AUSENTE',
                          icon: '×',
                          detail: 'text-white/60'
                        }

                  return (
                    <div
                      key={attendance.id}
                      className={`group relative isolate min-h-[72px] overflow-hidden rounded-lg border bg-gradient-to-br ${attendanceState.card} shadow-md backdrop-blur-sm transition-all duration-500 hover:shadow-lg min-[900px]:h-full min-[900px]:min-h-0 2xl:min-h-[88px] min-[1920px]:min-h-[96px]`}
                    >
                      <div className={`absolute inset-y-0 left-0 z-10 w-1 ${attendanceState.stripe}`} />

                      <div className="relative z-20 flex min-h-[72px] items-center gap-2 py-2 pl-2.5 pr-2 min-[900px]:h-full min-[900px]:min-h-0 2xl:min-h-[88px] 2xl:gap-3 2xl:px-4 min-[1920px]:min-h-[96px]">
                        <div className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-full shadow-md 2xl:h-14 2xl:w-14 min-[1920px]:h-16 min-[1920px]:w-16 ${attendanceState.avatar}`}>
                          {attendance.user.photoUrl && (
                            <img
                              src={attendance.user.photoUrl}
                              alt={getDisplayName(attendance.user)}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                                const fallback = e.currentTarget.nextElementSibling as HTMLElement
                                if (fallback) fallback.style.display = 'flex'
                              }}
                            />
                          )}
                          <span className={`${attendance.user.photoUrl ? 'hidden' : 'flex'} absolute inset-0 items-center justify-center text-sm font-bold text-white`}>
                            {getDisplayName(attendance.user).split(' ').map(n => n[0]).slice(0, 2).join('')}
                          </span>
                          <div className={`absolute -bottom-0.5 -right-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white shadow 2xl:h-6 2xl:w-6 2xl:text-xs ${attendanceState.badge}`}>
                            {attendanceState.icon}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4
                            title={getDisplayName(attendance.user)}
                            className="truncate text-xs font-bold leading-tight tracking-wide text-white sm:text-sm 2xl:text-base min-[1920px]:text-lg"
                          >
                            {getDisplayName(attendance.user).toUpperCase()}
                          </h4>
                          {attendance.user.party && (
                            <div className="mt-1 flex min-w-0 items-center gap-1 text-[10px] font-medium text-white/70 2xl:text-xs min-[1920px]:text-sm">
                              {attendance.user.partyLogoUrl && (
                                <img
                                  src={attendance.user.partyLogoUrl}
                                  alt=""
                                  className="h-3.5 w-3.5 shrink-0 object-contain 2xl:h-4 2xl:w-4"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                  }}
                                />
                              )}
                              <span className="truncate">{attendance.user.party}</span>
                            </div>
                          )}
                          {!attendance.isPresent && attendance.absenceJustification && (
                            <p
                              title={attendance.absenceJustification}
                              className={`mt-1 truncate text-[9px] leading-tight 2xl:text-xs ${attendanceState.detail}`}
                            >
                              {attendance.absenceJustification}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <div className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold text-white shadow sm:text-[10px] 2xl:px-3 2xl:py-1.5 2xl:text-xs min-[1920px]:text-sm ${attendanceState.badge}`}>
                            <div className={`h-1.5 w-1.5 rounded-full bg-white ${attendance.isPresent ? 'animate-pulse' : ''}`} />
                            {attendanceState.label}
                          </div>
                          {attendance.isPresent && attendance.arrivedAt && (
                            <span className={`text-[9px] font-medium 2xl:text-xs min-[1920px]:text-sm ${attendanceState.detail}`}>
                              {new Date(attendance.arrivedAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tela de Votação - Similar à de Presença */}
        {sessionData.currentVoting && sessionData.currentVoting.isActive && attendanceData && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan} min-[900px]:flex min-[900px]:h-full min-[900px]:min-h-0 min-[900px]:flex-col min-[900px]:overflow-hidden`}>
            <CardContent className="flex flex-col p-4 sm:p-6 min-[900px]:h-full min-[900px]:min-h-0 min-[900px]:p-4 2xl:p-6 min-[1920px]:p-8">
              <div className="relative mb-3 shrink-0 sm:mb-4">
                <div className="flex items-start justify-between gap-3">
                  {/* Título principal com gradiente */}
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <div className="relative">
                      <Vote className="mt-0.5 h-7 w-7 shrink-0 text-red-400 drop-shadow-lg 2xl:h-9 2xl:w-9" />
                      <div className="absolute inset-0 h-7 w-7 text-red-400/30 animate-ping"></div>
                    </div>
                    <div className="min-w-0">
                      <h3 className="mb-1 text-xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white to-red-200 sm:text-2xl 2xl:text-3xl min-[1920px]:text-4xl">
                        VOTAÇÃO EM ANDAMENTO
                      </h3>
                      <p className="text-sm font-medium leading-snug text-red-100/90 sm:text-base 2xl:text-xl min-[1920px]:text-2xl">
                        {sessionData.currentVoting.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {sessionData.currentVoting.type === 'document' && sessionData.currentVoting.documentType && (
                          <Badge variant="outline" className="border-white/30 py-0 text-[10px] text-white/70 2xl:text-sm">
                            {sessionData.currentVoting.documentType}
                          </Badge>
                        )}
                        {sessionData.currentVoting.type === 'matter' && (
                          <Badge variant="outline" className="border-white/30 py-0 text-[10px] text-white/70 2xl:text-sm">
                            MATÉRIA
                          </Badge>
                        )}
                        {isSecretVote && (
                          <Badge variant="outline" className="border-indigo-300/40 py-0 text-[10px] text-indigo-200 2xl:text-sm">
                            <Lock className="mr-1 h-3 w-3" />
                            VOTO SECRETO
                          </Badge>
                        )}
                        {sessionData.currentVoting.author && (
                          <span className="text-[10px] text-white/60 2xl:text-sm">
                            Autor informado: {sessionData.currentVoting.author}
                          </span>
                        )}
                      </div>
                      {sessionData.currentVoting.proponent && (
                        <div className="mt-1">
                          <ProponentInfo proponent={sessionData.currentVoting.proponent} compact />
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {!isSecretVote && (
                    <div className="grid shrink-0 grid-cols-3 gap-1.5 sm:gap-2">
                      <div className="min-w-[3.75rem] rounded-lg border border-green-300/30 bg-green-400/10 px-2 py-1.5 text-center">
                        <span className="block text-xl font-black leading-none tabular-nums text-green-200 sm:text-2xl 2xl:text-3xl">
                          {sessionData.currentVoting.votes.yes}
                        </span>
                        <span className="mt-1 block truncate text-[8px] font-bold uppercase text-green-100 sm:text-[9px] 2xl:text-xs">
                          Favoráveis
                        </span>
                      </div>
                      <div className="min-w-[3.75rem] rounded-lg border border-red-300/30 bg-red-400/10 px-2 py-1.5 text-center">
                        <span className="block text-xl font-black leading-none tabular-nums text-red-200 sm:text-2xl 2xl:text-3xl">
                          {sessionData.currentVoting.votes.no}
                        </span>
                        <span className="mt-1 block truncate text-[8px] font-bold uppercase text-red-100 sm:text-[9px] 2xl:text-xs">
                          Contrários
                        </span>
                      </div>
                      <div className="min-w-[3.75rem] rounded-lg border border-yellow-300/30 bg-yellow-400/10 px-2 py-1.5 text-center">
                        <span className="block text-xl font-black leading-none tabular-nums text-yellow-200 sm:text-2xl 2xl:text-3xl">
                          {sessionData.currentVoting.votes.abstention}
                        </span>
                        <span className="mt-1 block truncate text-[8px] font-bold uppercase text-yellow-100 sm:text-[9px] 2xl:text-xs">
                          Abstenções
                        </span>
                      </div>
                      <div className="col-span-3 flex items-center justify-center gap-1.5 border-t border-white/20 pt-1.5 text-[10px] font-semibold text-white/80 sm:text-xs 2xl:text-sm">
                        <Users className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" />
                        <span>{totalVotesCast} de {sessionData.currentVoting.totalVoters} votaram</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {isSecretVote ? (
                <div className="flex min-h-[150px] flex-1 flex-col items-center justify-center gap-5 p-4 text-center text-white sm:gap-7 2xl:gap-10 2xl:p-8">
                  <div className="grid w-full max-w-4xl grid-cols-3 gap-3 sm:gap-5">
                    <div className="rounded-xl border border-green-300/30 bg-green-400/10 px-2 py-4 sm:py-6">
                      <div className="text-3xl font-black tabular-nums text-green-200 sm:text-5xl 2xl:text-6xl min-[1920px]:text-7xl">
                        {sessionData.currentVoting.votes.yes}
                      </div>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-green-100 sm:text-sm 2xl:text-lg min-[1920px]:text-xl">
                        Favoráveis
                      </p>
                    </div>
                    <div className="rounded-xl border border-red-300/30 bg-red-400/10 px-2 py-4 sm:py-6">
                      <div className="text-3xl font-black tabular-nums text-red-200 sm:text-5xl 2xl:text-6xl min-[1920px]:text-7xl">
                        {sessionData.currentVoting.votes.no}
                      </div>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-red-100 sm:text-sm 2xl:text-lg min-[1920px]:text-xl">
                        Contrários
                      </p>
                    </div>
                    <div className="rounded-xl border border-yellow-300/30 bg-yellow-400/10 px-2 py-4 sm:py-6">
                      <div className="text-3xl font-black tabular-nums text-yellow-200 sm:text-5xl 2xl:text-6xl min-[1920px]:text-7xl">
                        {sessionData.currentVoting.votes.abstention}
                      </div>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-yellow-100 sm:text-sm 2xl:text-lg min-[1920px]:text-xl">
                        Abstenções
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white/80 sm:text-base 2xl:text-xl min-[1920px]:text-2xl">
                    <Lock className="h-4 w-4 text-indigo-200 2xl:h-6 2xl:w-6" />
                    <span>
                      {totalVotesCast} de {sessionData.currentVoting.totalVoters} votos registrados
                    </span>
                  </div>
                </div>
              ) : (
                <div className="h-[55vh] min-h-[250px] overflow-y-auto min-[900px]:h-auto min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:overflow-hidden">
                  <div className="grid grid-cols-1 content-start gap-2 p-2 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3 min-[900px]:auto-rows-min 2xl:gap-3 2xl:p-3">
                    {attendanceData.attendances
                      .filter(attendance => attendance.isPresent)
                      .map((attendance) => {
                      // Buscar o voto deste vereador
                      const userVote = votingVotes.find(vote => vote.user.id === attendance.user.id)
                      let voteColor = 'from-slate-600/20 via-gray-500/15 to-slate-500/10 border-gray-400/30'
                      let voteText = 'NÃO VOTOU'
                      let voteBadgeColor = 'bg-gray-500'
                      let voteIcon = '⏳'

                      if (userVote) {
                        if (userVote.voteType === 'YES') {
                          voteColor = 'from-emerald-500/30 via-green-500/25 to-teal-500/20 border-emerald-400/40'
                          voteText = 'FAVORÁVEL'
                          voteBadgeColor = 'bg-green-500'
                          voteIcon = '✓'
                        } else if (userVote.voteType === 'NO') {
                          voteColor = 'from-red-500/30 via-rose-500/25 to-red-500/20 border-red-400/40'
                          voteText = 'CONTRÁRIO'
                          voteBadgeColor = 'bg-red-500'
                          voteIcon = '✗'
                        } else if (userVote.voteType === 'ABSTENTION') {
                          voteColor = 'from-yellow-500/30 via-amber-500/25 to-orange-500/20 border-yellow-400/40'
                          voteText = 'ABSTENÇÃO'
                          voteBadgeColor = 'bg-yellow-500'
                          voteIcon = '○'
                        }
                      }

                      return (
                        <div 
                          key={attendance.id}
                          className={`group relative isolate min-h-[72px] overflow-visible rounded-lg border bg-gradient-to-br ${voteColor} shadow-md backdrop-blur-sm transition-all duration-500 hover:shadow-lg 2xl:min-h-[88px] min-[1920px]:min-h-[96px]`}
                        >
                          {userVote && (
                            <div
                              aria-hidden="true"
                              className={`vote-card-ring pointer-events-none absolute -inset-[2px] z-30 rounded-[10px] border-2 ${
                                userVote.voteType === 'YES' ? 'border-emerald-300/80' :
                                userVote.voteType === 'NO' ? 'border-red-300/80' :
                                'border-yellow-300/80'
                              }`}
                            />
                          )}

                          <div className={`absolute inset-y-0 left-0 z-10 w-1 ${
                            userVote
                              ? userVote.voteType === 'YES' ? 'bg-emerald-400' :
                                userVote.voteType === 'NO' ? 'bg-red-400' :
                                'bg-yellow-400'
                              : 'bg-gray-400'
                          }`}></div>

                          <div className="relative z-20 flex min-h-[72px] items-center gap-2 py-2 pl-2.5 pr-2 2xl:min-h-[88px] 2xl:gap-3 2xl:px-4 min-[1920px]:min-h-[96px]">
                            <div className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-full shadow-md 2xl:h-14 2xl:w-14 min-[1920px]:h-16 min-[1920px]:w-16 ${
                                userVote
                                  ? userVote.voteType === 'YES' ? 'bg-emerald-600 ring-2 ring-emerald-300/50' :
                                    userVote.voteType === 'NO' ? 'bg-red-600 ring-2 ring-red-300/50' :
                                    'bg-yellow-600 ring-2 ring-yellow-300/50'
                                  : 'bg-slate-600 ring-2 ring-white/20'
                              }`}>
                              {attendance.user.photoUrl && (
                                  <img 
                                    src={attendance.user.photoUrl} 
                                    alt={getDisplayName(attendance.user)}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      const fallback = e.currentTarget.nextElementSibling as HTMLElement
                                      if (fallback) fallback.style.display = 'flex'
                                    }}
                                  />
                              )}
                              <span className={`${attendance.user.photoUrl ? 'hidden' : 'flex'} absolute inset-0 items-center justify-center text-sm font-bold text-white`}>
                                {getDisplayName(attendance.user).split(' ').map(n => n[0]).slice(0, 2).join('')}
                              </span>
                              <div className={`absolute -bottom-0.5 -right-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white shadow 2xl:h-6 2xl:w-6 2xl:text-xs ${voteBadgeColor}`}>
                                {voteIcon}
                              </div>
                            </div>
                            
                            <div className="min-w-0 flex-1">
                                <h4 className="truncate text-xs font-bold leading-tight tracking-wide text-white sm:text-sm 2xl:text-base min-[1920px]:text-lg">
                                {getDisplayName(attendance.user).toUpperCase()}
                              </h4>
                              {attendance.user.party && (
                                <div className="mt-1 flex min-w-0 items-center gap-1 text-[10px] font-medium text-white/70 2xl:text-xs min-[1920px]:text-sm">
                                  {attendance.user.partyLogoUrl && (
                                    <img
                                      src={attendance.user.partyLogoUrl}
                                      alt=""
                                      className="h-3.5 w-3.5 shrink-0 object-contain 2xl:h-4 2xl:w-4"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none'
                                      }}
                                    />
                                  )}
                                  <span className="truncate">{attendance.user.party}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <div className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold text-white shadow sm:text-[10px] 2xl:px-3 2xl:py-1.5 2xl:text-xs min-[1920px]:text-sm ${
                                userVote
                                  ? userVote.voteType === 'YES' ? 'bg-green-600' :
                                    userVote.voteType === 'NO' ? 'bg-red-600' :
                                    'bg-yellow-600'
                                  : 'bg-slate-600'
                              }`}>
                                <div className={`h-1.5 w-1.5 rounded-full ${
                                  userVote ? 'bg-white animate-pulse' : 'bg-gray-300'
                                }`}></div>
                                {voteText}
                              </div>
                              {userVote && (
                                <div className={`text-[9px] font-medium 2xl:text-xs min-[1920px]:text-sm ${
                                  userVote.voteType === 'YES' ? 'text-emerald-300' :
                                  userVote.voteType === 'NO' ? 'text-red-300' :
                                  'text-yellow-300'
                                }`}>
                                  {new Date(userVote.votedAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                      })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Inscrições para Fala - Considerações Finais */}
        {/* Oculta esta seção se houver pronunciamento ativo na Tribuna Livre */}
        {/* Mostra lista de inscritos se estiver na fase de considerações finais ou se houver alguém falando */}
        {((sessionData.status === 'CONSIDERACOES_FINAIS') || hasActiveConsideracoesSpeaker) && !(sessionData.currentVoting && sessionData.currentVoting.isActive) && !tribunaLivre.some(r => r.isSpeaking) && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan}`}>
            <CardContent className="p-6 h-full">
              <div className="relative mb-8">
                <div className="flex items-center justify-between">
                  {/* Título principal com gradiente */}
                  <div className="flex items-center">
                    <div className="relative">
                      <Mic className="h-10 w-10 mr-4 text-purple-400 drop-shadow-lg" />
                      <div className="absolute inset-0 h-10 w-10 mr-4 text-purple-400/30 animate-ping"></div>
                    </div>
                    <div>
                      <h3 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-purple-200 mb-1 tracking-wide">
                        CONSIDERAÇÕES FINAIS
                      </h3>
                      <p className="text-lg text-purple-100/90 font-medium">
                        {hasActiveConsideracoesSpeaker
                          ? 'Pronunciamento em andamento'
                          : isSpeechRequestsOpen
                            ? 'Inscrições abertas'
                            : 'Lista de inscritos'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Status das inscrições */}
                  <div className="text-right">
                    <div className={`inline-flex items-center px-6 py-3 rounded-2xl font-bold text-lg text-white shadow-2xl backdrop-blur-sm border-2 ${
                      isSpeechRequestsOpen 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 border-green-300/40 shadow-green-500/30' 
                        : 'bg-gradient-to-r from-purple-500 to-indigo-600 border-purple-300/40 shadow-purple-500/30'
                    }`}>
                      <div className={`w-3 h-3 rounded-full mr-3 ${
                        isSpeechRequestsOpen ? 'bg-white animate-pulse' : 'bg-white/80'
                      }`}></div>
                      {hasActiveConsideracoesSpeaker
                        ? '🎤 FALANDO AGORA'
                        : isSpeechRequestsOpen
                          ? '📝 INSCRIÇÕES ABERTAS'
                          : '📋 LISTA DE INSCRITOS'}
                    </div>
                    
                    {/* Total de inscritos */}
                    <div className="mt-3">
                      <div className="text-right bg-white/10 px-4 py-2 rounded-xl backdrop-blur-sm border border-white/20">
                        <div className="text-2xl font-bold text-white">
                          {hasActiveConsideracoesSpeaker ? consideracoesFinaisSpeaking.length : consideracoesFinais.length}
                        </div>
                        <div className="text-xs text-white/80 uppercase tracking-wide">
                          {hasActiveConsideracoesSpeaker ? 'FALANDO AGORA' : 'TOTAL INSCRITOS'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <ScrollArea className="h-[calc(100%-200px)]">
                {consideracoesFinais.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-white/50 space-y-4">
                    <Mic className="h-16 w-16 opacity-30" />
                    <p className="text-xl font-medium">Aguardando inscrições...</p>
                  </div>
                ) : (
                <div className="grid grid-cols-1 content-start gap-4 p-2 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3">
                  {consideracoesFinaisVisible.map((request, index) => {
                    // Determinar cores baseado no status
                    let cardColor = 'from-slate-600/20 via-gray-500/15 to-slate-500/10 border-gray-400/30'
                    let statusText = 'AGUARDANDO'
                    let statusColor = 'bg-gray-500'
                    let statusIcon = '⏳'
                    
                    if (request.isSpeaking) {
                      cardColor = 'from-green-500/30 via-emerald-500/25 to-teal-500/20 border-emerald-400/40'
                      statusText = 'FALANDO AGORA'
                      statusColor = 'bg-green-500'
                      statusIcon = '🎤'
                    } else if (request.hasSpoken) {
                      cardColor = 'from-blue-500/20 via-indigo-500/15 to-blue-500/10 border-blue-400/30'
                      statusText = 'JÁ FALOU'
                      statusColor = 'bg-blue-500'
                      statusIcon = '✓'
                    }

                    // Calcular tempo decorrido se estiver falando
                    let timeElapsed = 0
                    let timeRemaining = 0
                    if (request.isSpeaking && request.startedAt && request.timeLimit) {
                      const startTime = new Date(request.startedAt).getTime()
                      const now = new Date().getTime()
                      timeElapsed = Math.floor((now - startTime) / 1000) // em segundos
                      const totalSeconds = request.timeLimit * 60
                      timeRemaining = Math.max(0, totalSeconds - timeElapsed)
                    }

                    return (
                      <div 
                        key={request.id}
                        className={`group relative overflow-hidden rounded-xl transition-all duration-700 ease-out bg-gradient-to-br ${cardColor} shadow-xl backdrop-blur-sm p-3 min-[1440px]:p-4 ${hasActiveConsideracoesSpeaker ? 'min-[900px]:col-span-3' : ''}`}
                        style={{
                          animationDelay: `${index * 50}ms`
                        }}
                      >
                        {/* Efeito de brilho */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out"></div>
                        
                        {/* Barra de status no topo */}
                        <div className={`absolute top-0 left-0 right-0 h-1 ${
                          request.isSpeaking ? 'bg-gradient-to-r from-emerald-400 to-green-500' :
                          request.hasSpoken ? 'bg-gradient-to-r from-blue-400 to-indigo-500' :
                          'bg-gradient-to-r from-gray-400 to-slate-500'
                        }`}></div>

                        <div className="relative flex items-center justify-between">
                          {/* Informações do inscrito */}
                          <div className="flex items-center gap-2 flex-1 min-w-0 min-[1440px]:gap-3">
                            {/* Avatar com Foto e Logo do Partido */}
                            <div className="relative">
                              <div className={`w-12 h-12 min-[1440px]:w-14 min-[1440px]:h-14 rounded-full flex items-center justify-center overflow-hidden shadow-lg border-2 ${
                                request.isSpeaking ? 'border-emerald-400 ring-4 ring-emerald-400/30' :
                                request.hasSpoken ? 'border-blue-400 ring-4 ring-blue-400/30' :
                                'border-gray-400 ring-4 ring-gray-400/20'
                              }`}>
                                {request.photoUrl ? (
                                  <img 
                                    src={request.photoUrl} 
                                    alt={request.name} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      const fallback = e.currentTarget.parentElement?.querySelector('.fallback-avatar') as HTMLElement;
                                      if (fallback) fallback.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                
                                <div className={`fallback-avatar w-full h-full items-center justify-center font-bold text-2xl text-white ${
                                  request.isSpeaking ? 'bg-gradient-to-br from-emerald-500 to-green-600' :
                                  request.hasSpoken ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                                  'bg-gradient-to-br from-gray-500 to-slate-600'
                                } ${request.photoUrl ? 'hidden' : 'flex'}`}>
                                  {index + 1}
                                </div>
                              </div>

                              {/* Logo do Partido */}
                              {request.partyLogoUrl && (
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white p-0.5 shadow-md flex items-center justify-center z-10">
                                  <img src={request.partyLogoUrl} alt="Partido" className="w-full h-full object-contain" />
                                </div>
                              )}
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h4 className="text-base min-[1440px]:text-lg font-bold text-white">{request.name}</h4>
                                <Badge variant="outline" className="text-xs border-white/30 text-white/70">
                                  {request.party}
                                </Badge>
                              </div>
                              <p className="text-white/70 text-sm line-clamp-2">{request.subject}</p>
                            </div>
                          </div>

                          {/* Status e timer */}
                          <div className="text-right ml-2 min-[1440px]:ml-4 shrink-0">
                            <Badge className={`${statusColor} text-white px-2 py-1 min-[1440px]:px-3 min-[1440px]:py-1.5 mb-2`}>
                              {statusIcon} {statusText}
                            </Badge>
                            
                            {/* Timer quando está falando */}
                            {request.isSpeaking && request.timeLimit && (
                              <div className="mt-2">
                                <div className="text-2xl font-mono font-bold text-white">
                                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                                </div>
                                <div className="text-xs text-white/60">
                                  Limite: {request.timeLimit} min
                                </div>
                                {/* Barra de progresso do tempo */}
                                <div className="mt-2 w-32 h-2 bg-white/20 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-1000 ${
                                      timeRemaining < 60 ? 'bg-gradient-to-r from-red-400 to-rose-500' :
                                      timeRemaining < 120 ? 'bg-gradient-to-r from-yellow-400 to-amber-500' :
                                      'bg-gradient-to-r from-green-400 to-emerald-500'
                                    }`}
                                    style={{
                                      width: `${Math.max(0, (timeRemaining / (request.timeLimit * 60)) * 100)}%`
                                    }}
                                  ></div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Inscrições para Fala - Tribuna Livre */}
        {/* Mostra apenas quem está falando agora */}
        {tribunaLivre.filter(r => r.isSpeaking).length > 0 && !(sessionData.currentVoting && sessionData.currentVoting.isActive) && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan}`}>
            <CardContent className="p-6 h-full">
              <div className="relative mb-8">
                <div className="flex items-center justify-between">
                  {/* Título principal com gradiente */}
                  <div className="flex items-center">
                    <div className="relative">
                      <Mic className="h-10 w-10 mr-4 text-yellow-400 drop-shadow-lg" />
                      <div className="absolute inset-0 h-10 w-10 mr-4 text-yellow-400/30 animate-ping"></div>
                    </div>
                    <div>
                      <h3 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-yellow-200 mb-1 tracking-wide">
                        TRIBUNA LIVRE
                      </h3>
                      <p className="text-lg text-yellow-100/90 font-medium">
                        {isSpeechRequestsOpen ? 'Manifestações abertas' : 'Lista de manifestações'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Status das inscrições */}
                  <div className="text-right">
                    <div className={`inline-flex items-center px-6 py-3 rounded-2xl font-bold text-lg text-white shadow-2xl backdrop-blur-sm border-2 ${
                      isSpeechRequestsOpen 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 border-green-300/40 shadow-green-500/30' 
                        : 'bg-gradient-to-r from-yellow-500 to-amber-600 border-yellow-300/40 shadow-yellow-500/30'
                    }`}>
                      <div className={`w-3 h-3 rounded-full mr-3 ${
                        isSpeechRequestsOpen ? 'bg-white animate-pulse' : 'bg-white/80'
                      }`}></div>
                      {isSpeechRequestsOpen ? '📝 ABERTAS' : '📋 LISTA'}
                    </div>
                    
                    {/* Total de inscritos */}
                    <div className="mt-3">
                      <div className="text-right bg-white/10 px-4 py-2 rounded-xl backdrop-blur-sm border border-white/20">
                        <div className="text-2xl font-bold text-white">
                          {tribunaLivre.filter(r => r.isSpeaking).length}
                        </div>
                        <div className="text-xs text-white/80 uppercase tracking-wide">
                          FALANDO AGORA
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <ScrollArea className="h-[calc(100%-200px)]">
                <div className="space-y-4 p-2">
                  {tribunaLivre.filter(r => r.isSpeaking).map((request, index) => {
                    // Determinar cores baseado no status (amarelo/dourado para Tribuna Livre)
                    let cardColor = 'from-slate-600/20 via-gray-500/15 to-slate-500/10 border-gray-400/30'
                    let statusText = 'AGUARDANDO'
                    let statusColor = 'bg-gray-500'
                    let statusIcon = '⏳'
                    
                    if (request.isSpeaking) {
                      cardColor = 'from-yellow-500/30 via-amber-500/25 to-yellow-500/20 border-yellow-400/40'
                      statusText = 'FALANDO AGORA'
                      statusColor = 'bg-yellow-500'
                      statusIcon = '🎤'
                    } else if (request.hasSpoken) {
                      cardColor = 'from-orange-500/20 via-amber-500/15 to-orange-500/10 border-orange-400/30'
                      statusText = 'JÁ FALOU'
                      statusColor = 'bg-orange-500'
                      statusIcon = '✓'
                    }

                    // Calcular tempo decorrido se estiver falando
                    let timeElapsed = 0
                    let timeRemaining = 0
                    if (request.isSpeaking && request.startedAt && request.timeLimit) {
                      const startTime = new Date(request.startedAt).getTime()
                      const now = new Date().getTime()
                      timeElapsed = Math.floor((now - startTime) / 1000) // em segundos
                      const totalSeconds = request.timeLimit * 60
                      timeRemaining = Math.max(0, totalSeconds - timeElapsed)
                    }

                    return (
                      <div 
                        key={request.id}
                        className={`group relative overflow-hidden rounded-xl transition-all duration-700 ease-out bg-gradient-to-br ${cardColor} shadow-xl backdrop-blur-sm p-6`}
                        style={{
                          animationDelay: `${index * 50}ms`
                        }}
                      >
                        {/* Efeito de brilho */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out"></div>
                        
                        {/* Barra de status no topo */}
                        <div className={`absolute top-0 left-0 right-0 h-1 ${
                          request.isSpeaking ? 'bg-gradient-to-r from-yellow-400 to-amber-500' :
                          request.hasSpoken ? 'bg-gradient-to-r from-orange-400 to-amber-500' :
                          'bg-gradient-to-r from-gray-400 to-slate-500'
                        }`}></div>

                        <div className="relative flex items-center justify-between">
                          {/* Informações do inscrito */}
                          <div className="flex items-center gap-4 flex-1">
                            {/* Número da ordem */}
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg ${
                              request.isSpeaking ? 'bg-gradient-to-br from-yellow-500 to-amber-600 ring-4 ring-yellow-400/30' :
                              request.hasSpoken ? 'bg-gradient-to-br from-orange-500 to-amber-600 ring-4 ring-orange-400/30' :
                              'bg-gradient-to-br from-gray-500 to-slate-600 ring-4 ring-gray-400/20'
                            } text-white`}>
                              {index + 1}
                            </div>
                            
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-1">
                                <h4 className="text-xl font-bold text-white">{request.name}</h4>
                                {request.profession && (
                                  <Badge variant="outline" className="text-xs border-white/30 text-white/70 bg-amber-500/20">
                                    {request.profession}
                                  </Badge>
                                )}
                                {!request.profession && (
                                  <Badge variant="outline" className="text-xs border-white/30 text-white/70 bg-amber-500/20">
                                    Cidadão
                                  </Badge>
                                )}
                              </div>
                              <p className="text-white/70 text-sm line-clamp-2">{request.subject}</p>
                            </div>
                          </div>

                          {/* Status e timer */}
                          <div className="text-right ml-4">
                            <Badge className={`${statusColor} text-white px-4 py-2 mb-2`}>
                              {statusIcon} {statusText}
                            </Badge>
                            
                            {/* Timer quando está falando */}
                            {request.isSpeaking && request.timeLimit && (
                              <div className="mt-2">
                                <div className="text-2xl font-mono font-bold text-white">
                                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                                </div>
                                <div className="text-xs text-white/60">
                                  Limite: {request.timeLimit} min
                                </div>
                                {/* Barra de progresso do tempo */}
                                <div className="mt-2 w-32 h-2 bg-white/20 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-1000 ${
                                      timeRemaining < 60 ? 'bg-gradient-to-r from-red-400 to-rose-500' :
                                      timeRemaining < 120 ? 'bg-gradient-to-r from-yellow-400 to-amber-500' :
                                      'bg-gradient-to-r from-yellow-400 to-amber-500'
                                    }`}
                                    style={{
                                      width: `${Math.max(0, (timeRemaining / (request.timeLimit * 60)) * 100)}%`
                                    }}
                                  ></div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Tela de Resultado da Votação (quando finalizada) */}
        {votingResult && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan} lg:h-full lg:min-h-0`}>
            <CardContent className="h-full p-3 sm:p-4">
              <div className="space-y-4 text-center sm:space-y-5">
                <div className="relative">
                  <div className="flex items-center justify-center">
                    <div className="relative">
                      <CheckCircle className="h-12 w-12 text-green-400 drop-shadow-lg sm:h-14 sm:w-14" />
                      <div className="absolute inset-0 h-12 w-12 text-green-400/30 animate-ping sm:h-14 sm:w-14"></div>
                    </div>
                  </div>
                  <h3 className="mt-2 text-2xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white to-green-200 sm:text-3xl">
                    RESULTADO DA VOTAÇÃO
                  </h3>
                  <p className="mt-1 text-base font-medium leading-snug text-green-100/90 sm:text-lg">
                    {votingResult.title}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="rounded-xl border border-green-400/30 bg-green-500/20 p-3 text-center backdrop-blur-sm sm:p-4">
                    <div className="mb-1 text-3xl font-bold text-green-400 sm:text-4xl">
                      {votingResult.results.yes}
                    </div>
                    <div className="text-xs uppercase tracking-wide text-green-300 sm:text-sm">
                      Favoráveis
                    </div>
                  </div>
                  <div className="rounded-xl border border-red-400/30 bg-red-500/20 p-3 text-center backdrop-blur-sm sm:p-4">
                    <div className="mb-1 text-3xl font-bold text-red-400 sm:text-4xl">
                      {votingResult.results.no}
                    </div>
                    <div className="text-xs uppercase tracking-wide text-red-300 sm:text-sm">
                      Contrários
                    </div>
                  </div>
                  <div className="rounded-xl border border-yellow-400/30 bg-yellow-500/20 p-3 text-center backdrop-blur-sm sm:p-4">
                    <div className="mb-1 text-3xl font-bold text-yellow-400 sm:text-4xl">
                      {votingResult.results.abstention || 0}
                    </div>
                    <div className="text-xs uppercase tracking-wide text-yellow-300 sm:text-sm">
                      Abstenções
                    </div>
                  </div>
                </div>

                <div className={`inline-flex items-center rounded-xl border-2 px-6 py-3 text-lg font-bold text-white shadow-xl backdrop-blur-sm sm:text-xl ${
                  votingResult.results.status === 'APPROVED' || votingResult.results.approved
                    ? 'bg-gradient-to-r from-emerald-500 to-green-600 border-emerald-300/40 shadow-emerald-500/30'
                    : 'bg-gradient-to-r from-red-500 to-rose-600 border-red-300/40 shadow-red-500/30'
                }`}>
                  <div className="mr-3 h-3 w-3 rounded-full bg-white animate-pulse"></div>
                  {votingResult.results.status === 'APPROVED' || votingResult.results.approved ? '✅ APROVADO' : '❌ REJEITADO'}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Vereador Falando nas Considerações Finais */}
        {currentSpeaker && sessionData.status === 'CONSIDERACOES_FINAIS' && !attendanceData?.isAttendanceOpen && SHOW_CONSIDERACOES_FINAIS_SPEAKER_CARD && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan}`}>
            <CardContent className="p-6 h-full">
              <div className="flex items-center mb-6">
                <Mic className="h-8 w-8 mr-3 text-green-400" />
                <div>
                  <h3 className="text-2xl font-bold text-white">
                    {getDisplayName(currentSpeaker.user)}
                  </h3>
                  <p className="text-lg opacity-80">
                    Considerações Finais - {currentSpeaker.subject}
                  </p>
                </div>
                <div className="ml-auto">
                  <Badge className="bg-green-600 text-white border-0 animate-pulse">
                    AO VIVO
                  </Badge>
                </div>
              </div>

              {/* Processos Legislativos do Vereador */}
              {currentSpeaker.legislativeProcesses.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center mb-4">
                    <BookOpen className="h-6 w-6 mr-2 text-blue-400" />
                    <h4 className="text-xl font-semibold text-white">
                      Processos Legislativos do Vereador
                    </h4>
                  </div>
                  
                  <ScrollArea className="h-[calc(100%-180px)]">
                    <div className="space-y-4">
                      {currentSpeaker.legislativeProcesses.map((process) => (
                        <div key={process.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="font-semibold text-white">
                              {process.number} - {process.title}
                            </h5>
                            <Badge 
                              variant="outline" 
                              className="text-xs border-white/30 text-white/80"
                            >
                              {process.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-white/80 leading-relaxed">
                            {process.description}
                          </p>
                          <div className="mt-2">
                            <Badge 
                              className={`text-xs ${
                                process.status === 'EM_TRAMITACAO' ? 'bg-yellow-600' :
                                process.status === 'APROVADO' ? 'bg-green-600' :
                                'bg-red-600'
                              } text-white border-0`}
                            >
                              {process.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
              
              {/* Mensagem se não há processos */}
              {currentSpeaker.legislativeProcesses.length === 0 && (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-white/60">
                    <BookOpen className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">
                      O vereador não possui processos legislativos cadastrados
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Documento Sendo Lido (quando não há votação ativa ou fala ativa) */}
        {readingDocument && !(sessionData.currentVoting && sessionData.currentVoting.isActive) && !currentSpeaker && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 min-[900px]:col-span-3 overflow-hidden`}>
            <CardContent className="p-4 min-[1440px]:p-5 h-full flex flex-col">
              {/* Header do documento */}
              <div className="mb-3 border-b border-white/20 pb-3 flex-shrink-0">
                <div className="flex items-start gap-3">
                  <FileText className="h-10 w-10 min-[1440px]:h-12 min-[1440px]:w-12 text-yellow-400 flex-shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-3xl min-[1440px]:text-4xl min-[1920px]:text-5xl font-bold text-white mb-2 break-words">{readingDocument.title}</h3>
                    <div className="flex flex-wrap gap-2 items-center text-base min-[1440px]:text-lg">
                      <Badge variant="outline" className="border-yellow-400/50 text-yellow-400">
                        {readingDocument.type}
                      </Badge>
                    </div>
                    {readingDocumentProponent?.fullName && (
                      <div className="mt-3">
                        <ProponentInfo proponent={readingDocumentProponent} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Conteúdo com scroll automático */}
              <div className="flex-1 overflow-hidden relative">
              <div className="text-xl leading-relaxed text-white/90 transition-transform duration-100 min-[1440px]:text-2xl 2xl:text-3xl min-[1920px]:text-4xl"
                  style={{
                    transform: `translateY(-${scrollPosition}px)`
                  }}
                >
                  {readingDocument.content.split('\n').map((paragraph: string, index: number) => (
                    <p key={index} className="mb-3">
                      {paragraph}
                    </p>
                  ))}
                  {/* Espaço extra no final para scroll completo */}
                  <div className="h-96"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Painel vazio quando não há conteúdo */}
        {!readingDocument && !currentSpeaker && !attendanceData?.isAttendanceOpen && !(sessionData.currentVoting && sessionData.currentVoting.isActive) && sessionData.status !== 'CONSIDERACOES_FINAIS' && !consideracoesFinais.some(r => r.isSpeaking) && (
          <Card className={`bg-white/10 backdrop-blur-sm border-white/20 ${mainContentSpan}`}>
            <CardContent className="p-6 h-full flex items-center justify-center">
              <div className="text-center text-white/60">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-xl">
                  {sessionData.status === 'CONSIDERACOES_FINAIS' ? 
                    'Aguardando vereador para considerações finais' :
                    'Nenhum documento sendo exibido no momento'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className={`${hasSidebarContent ? 'space-y-6' : 'hidden'} ${
          isVotingView ? 'min-[900px]:h-full min-[900px]:min-h-0 min-[900px]:space-y-4 min-[900px]:overflow-y-auto min-[900px]:pr-1' : ''
        }`}>
          {/* Votação Ativa */}
          {sessionData.currentVoting && !isSecretVote && !isVotingView && (
            <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                  <CardContent className="p-4 2xl:p-6">
                <div className="mb-3 flex items-center">
                  <Vote className="mr-2 h-6 w-6 shrink-0 text-red-400" />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-white 2xl:text-xl min-[1920px]:text-2xl">VOTAÇÃO EM ANDAMENTO</h3>
                    <div className="space-y-1">
                      <p className="text-sm leading-snug opacity-80 2xl:text-lg min-[1920px]:text-xl">{sessionData.currentVoting.title}</p>
                      {sessionData.currentVoting.type === 'document' && sessionData.currentVoting.documentType && (
                        <div className="flex gap-2">
                          <Badge variant="outline" className="text-xs border-white/30 text-white/70">
                            {sessionData.currentVoting.documentType}
                          </Badge>
                        </div>
                      )}
                      {sessionData.currentVoting.type === 'matter' && (
                        <Badge variant="outline" className="text-xs border-white/30 text-white/70">
                          MATÉRIA
                        </Badge>
                      )}
                      {sessionData.currentVoting.isSecret && (
                        <Badge variant="outline" className="border-indigo-300/40 text-xs text-indigo-200">
                          <Lock className="mr-1 h-3 w-3" />
                          VOTO SECRETO
                        </Badge>
                      )}
                      {sessionData.currentVoting.proponent && (
                        <div>
                          <ProponentInfo proponent={sessionData.currentVoting.proponent} compact />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-green-400/30 bg-green-500/15 p-2 text-center">
                      <div className="text-2xl font-bold leading-none text-green-400 2xl:text-4xl">
                        {sessionData.currentVoting.votes.yes}
                      </div>
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-green-300 2xl:text-sm">
                        Favoráveis
                      </div>
                    </div>
                    <div className="rounded-lg border border-red-400/30 bg-red-500/15 p-2 text-center">
                      <div className="text-2xl font-bold leading-none text-red-400 2xl:text-4xl">
                        {sessionData.currentVoting.votes.no}
                      </div>
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-red-300 2xl:text-sm">
                        Contrários
                      </div>
                    </div>
                    <div className="rounded-lg border border-yellow-400/30 bg-yellow-500/15 p-2 text-center">
                      <div className="text-2xl font-bold leading-none text-yellow-400 2xl:text-4xl">
                        {sessionData.currentVoting.votes.abstention}
                      </div>
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-yellow-300 2xl:text-sm">
                        Abstenções
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 border-t border-white/20 pt-2 text-sm font-semibold 2xl:text-lg">
                    <Users className="h-4 w-4 2xl:h-5 2xl:w-5" />
                    <span>
                      {sessionData.currentVoting.votes.yes + sessionData.currentVoting.votes.no + sessionData.currentVoting.votes.abstention}
                      / {sessionData.currentVoting.totalVoters} votaram
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Timer */}
          {sessionData.timer?.isActive && (
            <Card className="bg-white/10 backdrop-blur-sm border-white/20">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center mb-4">
                  <Clock className="h-8 w-8 mr-3 text-orange-400" />
                  <h3 className="text-xl font-bold text-white">
                    {sessionData.timer.phase}
                  </h3>
                </div>
                
                <div className="text-6xl font-mono font-bold text-orange-400 mb-4">
                  {formatTimer(sessionData.timer.timeRemaining)}
                </div>
                
                <Progress 
                  value={sessionData.timer.timeRemaining > 0 ? (sessionData.timer.timeRemaining / 300) * 100 : 0}
                  className="h-3 bg-white/20"
                />
                
                <p className="text-sm opacity-80 mt-2">
                  Tempo restante
                </p>
              </CardContent>
            </Card>
          )}

          {/* Status da Presença (Sidebar) - Aparece quando a chamada está aberta mas tem outro conteúdo principal */}
          {attendanceData && attendanceData.isAttendanceOpen && 
           ((sessionData.currentVoting && sessionData.currentVoting.isActive) || 
             (sessionData.status === 'CONSIDERACOES_FINAIS') || 
             consideracoesFinais.some(r => r.isSpeaking) || 
             tribunaLivre.some(r => r.isSpeaking)) && (
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 mb-6">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-white" />
                    <h3 className="font-bold text-white">PRESENÇA</h3>
                  </div>
                  <Badge className={`${attendanceData.hasQuorum ? 'bg-green-500' : 'bg-red-500'} text-white border-0 text-[10px] px-2`}>
                    {attendanceData.hasQuorum ? 'QUÓRUM' : 'AGUARDANDO'}
                  </Badge>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-3xl font-bold text-white">
                    {attendanceData.presentCount}<span className="text-lg text-white/60">/{attendanceData.totalCount}</span>
                  </div>
                </div>
                <Progress 
                  value={(attendanceData.presentCount / attendanceData.totalCount) * 100}
                  className="h-2 bg-white/20 mt-2"
                />
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </div>
  )
}
