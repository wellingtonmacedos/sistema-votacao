

"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn, getDisplayName } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import { toast } from "react-hot-toast"
import { 
  Users, 
  Settings, 
  UserPlus, 
  Database,
  Activity,
  Shield,
  Calendar,
  FileText,
  Play,
  Vote,
  CheckCircle,
  Clock,
  Gavel,
  MessageSquare,
  Mic,
  ArrowRight,
  Plus,
  Monitor,
  StopCircle,
  Eye,
  Timer,
  BookOpen,
  User,
  Trash2,
  Edit,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Briefcase,
  ScrollText,
  ListChecks,
  Megaphone,
  Building2,
  Upload,
  Loader2,
  BarChart,
  Menu,
  ExternalLink,
  History as HistoryIcon,
  Layers,
  Lock,
  Save,
  Search,
  Sparkles,
  Info,
  MoreVertical,
  FolderOpen
} from "lucide-react"
import Link from "next/link"
import { toPhaseStatusKey } from "@/lib/phase-utils"

// Filtro de documentos por fase (usado no Controle Principal da Sessão)
const PHASE_DOCUMENT_FILTERS: Record<string, (doc: any) => boolean> = {
  PEQUENO_EXPEDIENTE: (doc) =>
    doc.phase === 'PEQUENO_EXPEDIENTE' ||
    ['ATA_ANTERIOR', 'DISPENSA_ATA', 'COMUNICADO'].includes(doc.type),
  GRANDE_EXPEDIENTE: (doc) =>
    doc.phase === 'GRANDE_EXPEDIENTE' ||
    ['REQUERIMENTO', 'PROJETO', 'INDICACAO', 'MOCAO'].includes(doc.type) ||
    Boolean(doc.isGrandeExpediente),
  ORDEM_DO_DIA: (doc) => Boolean(doc.isOrdemDoDia)
}

// Definição dos itens do menu lateral
const menuItems = [
  { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard, color: 'text-blue-600' },
  { id: 'vereadores', label: 'Vereadores', icon: Users, color: 'text-indigo-600' },
  { id: 'sessoes', label: 'Sessões', icon: Calendar, color: 'text-purple-600' },
  { id: 'fases', label: 'Fases', icon: Layers, color: 'text-fuchsia-600' },
  { id: 'tipos-documento', label: 'Tipos de Docs', icon: Briefcase, color: 'text-sky-600' },
  { id: 'painel', label: 'Painel Público', icon: Monitor, color: 'text-cyan-600' },
  { id: 'pequeno', label: 'Peq. Expediente', icon: FileText, color: 'text-green-600' },
  { id: 'grande', label: 'Gr. Expediente', icon: ScrollText, color: 'text-emerald-600' },
  { id: 'ordem', label: 'Ordem do Dia', icon: ListChecks, color: 'text-orange-600' },
  { id: 'consideracoes', label: 'Considerações', icon: MessageSquare, color: 'text-violet-600' },
  { id: 'tribuna', label: 'Tribuna Livre', icon: Megaphone, color: 'text-amber-600' },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart, color: 'text-pink-600', href: '/admin/relatorios' },
  { id: 'auditoria', label: 'Auditoria', icon: Shield, color: 'text-rose-600', href: '/admin/auditoria' },
]

// Componente para gerenciar Considerações Finais
function ConsideracoesFinaisTab() {
  const [speechRequests, setSpeechRequests] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState('')
  const [speechSubject, setSpeechSubject] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [sessionStatus, setSessionStatus] = useState<any>(null)
  const [selectedTimes, setSelectedTimes] = useState<{[key: string]: number}>({})
  const [customTimes, setCustomTimes] = useState<{[key: string]: string}>({})

  useEffect(() => {
    fetchData()
    fetchSessionStatus()
    // Mantém o status da sessão atualizado enquanto a aba está aberta,
    // evitando que o botão de inscrições fique com estado obsoleto.
    const interval = setInterval(fetchSessionStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchSessionStatus = async () => {
    try {
      const response = await fetch('/api/session/status')
      if (response.ok) {
        const data = await response.json()
        setSessionStatus(data)
      }
    } catch (error) {
      console.error('Erro ao carregar status da sessão:', error)
    }
  }

  const fetchData = async () => {
    try {
      // Buscar solicitações de fala do tipo CONSIDERACOES_FINAIS
      const speechResponse = await fetch('/api/speech-request?type=CONSIDERACOES_FINAIS')
      if (speechResponse.ok) {
        const speechData = await speechResponse.json()
        setSpeechRequests(speechData)
      }

      // Buscar lista de vereadores
      const usersResponse = await fetch('/api/users?role=COUNCILOR')
      if (usersResponse.ok) {
        const usersData = await usersResponse.json()
        setUsers(usersData)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    }
  }

  const handleApproveSpeech = async (speechId: string, isApproved: boolean) => {
    try {
      const response = await fetch(`/api/speech-request/${speechId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isApproved })
      })
      
      if (response.ok) {
        toast.success(isApproved ? 'Solicitação aprovada!' : 'Solicitação rejeitada!')
        fetchData()
      }
    } catch (error) {
      toast.error('Erro ao processar solicitação')
    }
  }

  const handleStartSpeech = async (speechId: string) => {
    const timeLimit = selectedTimes[speechId] || 5 // Default 5 minutos
    
    try {
      const response = await fetch('/api/admin/speech-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          speechRequestId: speechId,
          timeLimit 
        })
      })
      
      if (response.ok) {
        toast.success('Pronunciamento iniciado!')
        fetchData()
        fetchSessionStatus()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao iniciar pronunciamento')
      }
    } catch (error) {
      toast.error('Erro ao iniciar pronunciamento')
    }
  }

  const handleEndSpeech = async (speechId: string) => {
    try {
      const response = await fetch('/api/admin/speech-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          speechRequestId: speechId
        })
      })
      
      if (response.ok) {
        toast.success('Pronunciamento finalizado!')
        fetchData()
        fetchSessionStatus()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao finalizar pronunciamento')
      }
    } catch (error) {
      toast.error('Erro ao finalizar pronunciamento')
    }
  }

  const handleTimeSelection = (speechId: string, minutes: number) => {
    setSelectedTimes(prev => ({ ...prev, [speechId]: minutes }))
    setCustomTimes(prev => ({ ...prev, [speechId]: '' })) // Limpar custom time ao selecionar preset
  }

  const handleCustomTimeChange = (speechId: string, value: string) => {
    setCustomTimes(prev => ({ ...prev, [speechId]: value }))
    const minutes = parseInt(value)
    if (!isNaN(minutes) && minutes > 0) {
      setSelectedTimes(prev => ({ ...prev, [speechId]: minutes }))
    }
  }

  const handleAddSpeechRequest = async () => {
    if (!selectedUser || !speechSubject) return
    
    try {
      const response = await fetch('/api/speech-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: selectedUser,
          subject: speechSubject,
          type: 'CONSIDERACOES_FINAIS'
        })
      })
      
      if (response.ok) {
        toast.success('Vereador cadastrado nas considerações finais!')
        setSelectedUser('')
        setSpeechSubject('')
        setIsDialogOpen(false)
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao cadastrar vereador')
      }
    } catch (error) {
      toast.error('Erro ao cadastrar vereador')
    }
  }

  const handleDeleteSpeechRequest = async (speechId: string) => {
    if (!confirm('Tem certeza que deseja remover esta solicitação?')) return
    
    try {
      const response = await fetch(`/api/speech-request/${speechId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        toast.success('Solicitação removida!')
        fetchData()
      }
    } catch (error) {
      toast.error('Erro ao remover solicitação')
    }
  }

  const handleToggleSpeechRequests = async () => {
    if (!sessionStatus?.id) {
      toast.error('Nenhuma sessão ativa encontrada')
      return
    }

    const isOpen = !sessionStatus.isSpeechRequestsOpen
    
    try {
      const response = await fetch('/api/admin/toggle-speech-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: sessionStatus.id,
          isOpen
        })
      })
      
      if (response.ok) {
        toast.success(isOpen ? 'Inscrições abertas!' : 'Inscrições fechadas!')
        fetchSessionStatus()
      } else {
        const error = await response.json().catch(() => null)
        toast.error(error?.error || 'Não foi possível atualizar as inscrições')
      }
    } catch (error) {
      toast.error('Erro ao gerenciar inscrições')
    }
  }

  return (
    <div className="space-y-6">
      {/* Controles de inscrições */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-lg font-semibold">Gerenciar Solicitações de Fala</h3>
          <Badge 
            variant={sessionStatus?.isSpeechRequestsOpen ? "default" : "secondary"}
            className={sessionStatus?.isSpeechRequestsOpen ? "bg-green-600" : ""}
          >
            {sessionStatus?.isSpeechRequestsOpen ? "Inscrições Abertas" : "Inscrições Fechadas"}
          </Badge>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row">
          <Button
            variant={sessionStatus?.isSpeechRequestsOpen ? "destructive" : "default"}
            onClick={handleToggleSpeechRequests}
            className="w-full lg:w-auto"
          >
            {sessionStatus?.isSpeechRequestsOpen ? (
              <>
                <StopCircle className="h-4 w-4 mr-1" />
                Fechar Inscrições
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1" />
                Abrir Inscrições
              </>
            )}
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full lg:w-auto">
                <UserPlus className="h-4 w-4 mr-1" />
                Cadastrar Vereador
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cadastrar Vereador nas Considerações Finais</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Selecionar Vereador</label>
                  <Select value={selectedUser} onValueChange={setSelectedUser}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um vereador" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {getDisplayName(user)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Assunto da Fala</label>
                  <Input
                    value={speechSubject}
                    onChange={(e) => setSpeechSubject(e.target.value)}
                    placeholder="Ex: Questões sobre obras públicas"
                  />
                </div>
                <div className="flex flex-col gap-2 lg:flex-row">
                  <Button className="w-full lg:w-auto" onClick={handleAddSpeechRequest}>Cadastrar</Button>
                  <Button className="w-full lg:w-auto" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Lista de solicitações */}
      <div className="space-y-4">
        {speechRequests.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Nenhuma solicitação de fala ainda</p>
        ) : (
          speechRequests.map((request) => (
            <div key={request.id} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">{request.subject}</h4>
                <p className="text-sm text-gray-600">
                  Solicitado por: {request.user ? getDisplayName(request.user) : request.citizenName || 'N/A'}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant={request.isApproved ? 'default' : 'secondary'}>
                    {request.isApproved ? 'Aprovada' : 'Pendente'}
                  </Badge>
                  {request.hasSpoken && <Badge variant="outline">Já falou</Badge>}
                  {request.isSpeaking && <Badge className="bg-green-600">Falando agora</Badge>}
                </div>
                {request.legislativeProcesses?.length > 0 && (
                  <p className="text-xs text-blue-600 mt-1">
                    {request.legislativeProcesses.length} processo(s) legislativo(s)
                  </p>
                )}
              </div>
              
              <div className="flex flex-col gap-3">
                {!request.isApproved && (
                  <div className="flex gap-2">
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => handleApproveSpeech(request.id, true)}
                      className="bg-green-50 hover:bg-green-100"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Aprovar
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteSpeechRequest(request.id)}
                      className="bg-red-50 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Remover
                    </Button>
                  </div>
                )}
                
                {request.isApproved && !request.hasSpoken && (
                  <>
                    {!request.isSpeaking && (
                      <div className="flex flex-col gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <label className="text-xs font-medium text-gray-700">
                          Tempo de Pronunciamento:
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 1 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 1)}
                            className="w-16"
                          >
                            1 min
                          </Button>
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 5 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 5)}
                            className="w-16"
                          >
                            5 min
                          </Button>
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 10 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 10)}
                            className="w-16"
                          >
                            10 min
                          </Button>
                          <Input
                            type="number"
                            placeholder="Custom"
                            value={customTimes[request.id] || ''}
                            onChange={(e) => handleCustomTimeChange(request.id, e.target.value)}
                            className="w-24 h-9"
                            min="1"
                          />
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          Tempo selecionado: <span className="font-semibold">{selectedTimes[request.id] || 5} minutos</span>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleStartSpeech(request.id)}
                          className="bg-green-600 hover:bg-green-700 mt-2"
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Iniciar Pronunciamento
                        </Button>
                      </div>
                    )}
                    
                    {request.isSpeaking && (
                      <div className="flex flex-col gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-700">
                            🎤 Falando agora
                          </span>
                          <Badge className="bg-green-600">
                            {request.timeLimit} min
                          </Badge>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleEndSpeech(request.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <StopCircle className="h-4 w-4 mr-1" />
                          Encerrar Pronunciamento
                        </Button>
                      </div>
                    )}
                  </>
                )}
                
                {request.hasSpoken && (
                  <Badge variant="outline" className="w-fit">✓ Concluído</Badge>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
// Componente para gerenciar Tribuna Livre
function TribunaLivreTab() {
  const [speechRequests, setSpeechRequests] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState('')
  const [speechSubject, setSpeechSubject] = useState('')
  const [manifestationSubject, setManifestationSubject] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [sessionStatus, setSessionStatus] = useState<any>(null)
  const [selectedTimes, setSelectedTimes] = useState<{[key: string]: number}>({})
  const [customTimes, setCustomTimes] = useState<{[key: string]: string}>({})

  useEffect(() => {
    fetchData()
    fetchSessionStatus()
    // Mantém o status da sessão atualizado enquanto a aba está aberta,
    // evitando que o botão de inscrições fique com estado obsoleto.
    const interval = setInterval(fetchSessionStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchSessionStatus = async () => {
    try {
      const response = await fetch('/api/session/status')
      if (response.ok) {
        const data = await response.json()
        setSessionStatus(data)
      }
    } catch (error) {
      console.error('Erro ao carregar status da sessão:', error)
    }
  }

  const fetchData = async () => {
    try {
      // Buscar solicitações de fala do tipo TRIBUNA_LIVE
      const speechResponse = await fetch('/api/speech-request?type=TRIBUNA_LIVE')
      if (speechResponse.ok) {
        const speechData = await speechResponse.json()
        setSpeechRequests(speechData)
      }

      // Buscar lista de vereadores
      const usersResponse = await fetch('/api/users?role=COUNCILOR')
      if (usersResponse.ok) {
        const usersData = await usersResponse.json()
        setUsers(usersData)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    }
  }

  const handleApproveSpeech = async (speechId: string, isApproved: boolean) => {
    try {
      const response = await fetch(`/api/speech-request/${speechId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isApproved })
      })
      
      if (response.ok) {
        toast.success(isApproved ? 'Solicitação aprovada!' : 'Solicitação rejeitada!')
        fetchData()
      }
    } catch (error) {
      toast.error('Erro ao processar solicitação')
    }
  }

  const handleStartSpeech = async (speechId: string) => {
    const timeLimit = selectedTimes[speechId] || 5 // Default 5 minutos
    
    try {
      const response = await fetch('/api/admin/speech-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          speechRequestId: speechId,
          timeLimit 
        })
      })
      
      if (response.ok) {
        toast.success('Manifestação iniciada!')
        fetchData()
        fetchSessionStatus()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao iniciar manifestação')
      }
    } catch (error) {
      toast.error('Erro ao iniciar manifestação')
    }
  }

  const handleEndSpeech = async (speechId: string) => {
    try {
      const response = await fetch('/api/admin/speech-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          speechRequestId: speechId
        })
      })
      
      if (response.ok) {
        toast.success('Manifestação finalizada!')
        fetchData()
        fetchSessionStatus()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao finalizar manifestação')
      }
    } catch (error) {
      toast.error('Erro ao finalizar manifestação')
    }
  }

  const handleTimeSelection = (speechId: string, minutes: number) => {
    setSelectedTimes(prev => ({ ...prev, [speechId]: minutes }))
    setCustomTimes(prev => ({ ...prev, [speechId]: '' })) // Limpar custom time ao selecionar preset
  }

  const handleCustomTimeChange = (speechId: string, value: string) => {
    setCustomTimes(prev => ({ ...prev, [speechId]: value }))
    const minutes = parseInt(value)
    if (!isNaN(minutes) && minutes > 0) {
      setSelectedTimes(prev => ({ ...prev, [speechId]: minutes }))
    }
  }

  const handleAddSpeechRequest = async () => {
    if (!selectedUser || !manifestationSubject) return
    
    try {
      const response = await fetch('/api/speech-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          citizenName: selectedUser,
          citizenProfession: speechSubject || null,
          subject: manifestationSubject,
          type: 'TRIBUNA_LIVE'
        })
      })
      
      if (response.ok) {
        toast.success('Cidadão cadastrado na Tribuna Livre!')
        setSelectedUser('')
        setSpeechSubject('')
        setManifestationSubject('')
        setIsDialogOpen(false)
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao cadastrar cidadão')
      }
    } catch (error) {
      toast.error('Erro ao cadastrar cidadão')
    }
  }

  const handleDeleteSpeechRequest = async (speechId: string) => {
    if (!confirm('Tem certeza que deseja remover esta solicitação?')) return
    
    try {
      const response = await fetch(`/api/speech-request/${speechId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        toast.success('Solicitação removida!')
        fetchData()
      }
    } catch (error) {
      toast.error('Erro ao remover solicitação')
    }
  }

  const handleToggleSpeechRequests = async () => {
    if (!sessionStatus?.id) {
      toast.error('Nenhuma sessão ativa encontrada')
      return
    }

    const isOpen = !sessionStatus.isSpeechRequestsOpen
    
    try {
      const response = await fetch('/api/admin/toggle-speech-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: sessionStatus.id,
          isOpen
        })
      })
      
      if (response.ok) {
        toast.success(isOpen ? 'Inscrições abertas!' : 'Inscrições fechadas!')
        fetchSessionStatus()
      } else {
        const error = await response.json().catch(() => null)
        toast.error(error?.error || 'Não foi possível atualizar as inscrições')
      }
    } catch (error) {
      toast.error('Erro ao gerenciar inscrições')
    }
  }

  return (
    <div className="space-y-6">
      {/* Controles de inscrições */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-lg font-semibold">Gerenciar Tribuna Livre</h3>
          <Badge 
            variant={sessionStatus?.isSpeechRequestsOpen ? "default" : "secondary"}
            className={sessionStatus?.isSpeechRequestsOpen ? "bg-yellow-600" : ""}
          >
            {sessionStatus?.isSpeechRequestsOpen ? "Inscrições Abertas" : "Inscrições Fechadas"}
          </Badge>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row">
          <Button
            variant={sessionStatus?.isSpeechRequestsOpen ? "destructive" : "default"}
            onClick={handleToggleSpeechRequests}
            className={cn(
              "w-full lg:w-auto",
              !sessionStatus?.isSpeechRequestsOpen && "bg-yellow-600 hover:bg-yellow-700"
            )}
          >
            {sessionStatus?.isSpeechRequestsOpen ? (
              <>
                <StopCircle className="h-4 w-4 mr-1" />
                Fechar Inscrições
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1" />
                Abrir Inscrições
              </>
            )}
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full lg:w-auto">
                <UserPlus className="h-4 w-4 mr-1" />
                Cadastrar Cidadão
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cadastrar Cidadão na Tribuna Livre</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Nome Completo do Cidadão *</label>
                  <Input
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    placeholder="Ex: João da Silva Santos"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Profissão (opcional)</label>
                  <Input
                    value={speechSubject}
                    onChange={(e) => setSpeechSubject(e.target.value)}
                    placeholder="Ex: Professora, Comerciante, Engenheiro..."
                  />
                  <p className="text-xs text-gray-500 mt-1">Informação exibida no painel público</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Assunto da Manifestação *</label>
                  <Textarea
                    value={manifestationSubject}
                    onChange={(e) => setManifestationSubject(e.target.value)}
                    placeholder="Ex: Solicitação de melhorias no bairro Vila Nova"
                    rows={3}
                  />
                </div>
                <div className="flex flex-col gap-2 lg:flex-row">
                  <Button onClick={handleAddSpeechRequest} className="w-full bg-yellow-600 hover:bg-yellow-700 lg:w-auto" disabled={!selectedUser || !manifestationSubject}>
                    Cadastrar
                  </Button>
                  <Button className="w-full lg:w-auto" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Lista de solicitações */}
      <div className="space-y-4">
        {speechRequests.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Nenhuma manifestação agendada ainda</p>
        ) : (
          speechRequests.map((request) => (
            <div key={request.id} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between p-4 border rounded-lg border-yellow-200 bg-yellow-50/30">
              <div>
                <h4 className="font-medium">{request.subject}</h4>
                <p className="text-sm text-gray-600">
                  Solicitado por: {request.user ? getDisplayName(request.user) : request.citizenName || 'N/A'}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant={request.isApproved ? 'default' : 'secondary'} className={request.isApproved ? 'bg-yellow-600' : ''}>
                    {request.isApproved ? 'Aprovada' : 'Pendente'}
                  </Badge>
                  {request.hasSpoken && <Badge variant="outline">Já falou</Badge>}
                  {request.isSpeaking && <Badge className="bg-yellow-600">Falando agora</Badge>}
                </div>
              </div>
              
              <div className="flex flex-col gap-3">
                {!request.isApproved && (
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => handleApproveSpeech(request.id, true)}
                      className="bg-green-50 hover:bg-green-100"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Aprovar
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteSpeechRequest(request.id)}
                      className="bg-red-50 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Remover
                    </Button>
                  </div>
                )}
                
                {request.isApproved && !request.hasSpoken && (
                  <>
                    {!request.isSpeaking && (
                      <div className="flex flex-col gap-2 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <label className="text-xs font-medium text-gray-700">
                          Tempo de Manifestação:
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 1 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 1)}
                            className={selectedTimes[request.id] === 1 ? "bg-yellow-600 hover:bg-yellow-700 w-16" : "w-16"}
                          >
                            1 min
                          </Button>
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 5 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 5)}
                            className={selectedTimes[request.id] === 5 ? "bg-yellow-600 hover:bg-yellow-700 w-16" : "w-16"}
                          >
                            5 min
                          </Button>
                          <Button
                            size="sm"
                            variant={selectedTimes[request.id] === 10 ? "default" : "outline"}
                            onClick={() => handleTimeSelection(request.id, 10)}
                            className={selectedTimes[request.id] === 10 ? "bg-yellow-600 hover:bg-yellow-700 w-16" : "w-16"}
                          >
                            10 min
                          </Button>
                          <Input
                            type="number"
                            placeholder="Custom"
                            value={customTimes[request.id] || ''}
                            onChange={(e) => handleCustomTimeChange(request.id, e.target.value)}
                            className="w-24 h-9"
                            min="1"
                          />
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          Tempo selecionado: <span className="font-semibold">{selectedTimes[request.id] || 5} minutos</span>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleStartSpeech(request.id)}
                          className="bg-yellow-600 hover:bg-yellow-700 mt-2"
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Iniciar Manifestação
                        </Button>
                      </div>
                    )}
                    
                    {request.isSpeaking && (
                      <div className="flex flex-col gap-2 p-3 bg-yellow-50 rounded-lg border border-yellow-300">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-yellow-700">
                            🎤 Falando agora
                          </span>
                          <Badge className="bg-yellow-600">
                            {request.timeLimit} min
                          </Badge>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleEndSpeech(request.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <StopCircle className="h-4 w-4 mr-1" />
                          Encerrar Manifestação
                        </Button>
                      </div>
                    )}
                  </>
                )}
                
                {request.hasSpoken && (
                  <Badge variant="outline" className="w-fit">✓ Concluído</Badge>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

const PHASE_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#a855f7', '#eab308', '#6b7280'
]

function DocumentTypesTab() {
  const [documentTypes, setDocumentTypes] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingDocumentType, setEditingDocumentType] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [deleteTarget, setDeleteTarget] = useState<any>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [valueManuallyEdited, setValueManuallyEdited] = useState(false)
  const [formError, setFormError] = useState('')
  const [formData, setFormData] = useState<{
    label: string
    value: string
    orderIndex: number
    isActive: boolean
  }>({
    label: '',
    value: '',
    orderIndex: 0,
    isActive: true
  })

  useEffect(() => {
    fetchDocumentTypes()
  }, [])

  const fetchDocumentTypes = async () => {
    try {
      const response = await fetch('/api/admin/document-types')
      if (response.ok) {
        const data = await response.json()
        setDocumentTypes(data)
      }
    } catch (error) {
      console.error('Erro ao carregar tipos de documento:', error)
      toast.error('Erro ao carregar tipos de documento')
    } finally {
      setIsLoading(false)
    }
  }

  // Gera o código interno a partir do nome exibido (ex.: "Ofício" -> "OFICIO")
  const slugifyValue = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60)

  const resetForm = () => {
    setEditingDocumentType(null)
    setValueManuallyEdited(false)
    setFormError('')
    setFormData({
      label: '',
      value: '',
      orderIndex: documentTypes.length,
      isActive: true
    })
  }

  const activeCount = documentTypes.filter((item) => item.isActive).length
  const inactiveCount = documentTypes.length - activeCount

  const filteredDocumentTypes = documentTypes.filter((item) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' ? item.isActive : !item.isActive)
    const term = searchTerm.trim().toLowerCase()
    const matchesTerm =
      term.length === 0 ||
      item.label.toLowerCase().includes(term) ||
      item.value.toLowerCase().includes(term)
    return matchesStatus && matchesTerm
  })

  const handleSubmit = async () => {
    const label = formData.label.trim()
    const value = formData.value.trim()

    if (!label) {
      setFormError('Informe o nome de exibição do tipo.')
      return
    }
    if (!value) {
      setFormError('Informe o código interno do tipo.')
      return
    }
    if (!/^[A-Z0-9_]+$/.test(value)) {
      setFormError('O código deve conter apenas letras maiúsculas, números e underscore.')
      return
    }
    const duplicated = documentTypes.some(
      (item) => item.value === value && item.id !== editingDocumentType?.id
    )
    if (duplicated) {
      setFormError('Já existe um tipo com esse código.')
      return
    }

    setFormError('')
    setIsSaving(true)
    try {
      const body = editingDocumentType
        ? { id: editingDocumentType.id, ...formData, label, value }
        : { ...formData, label, value }

      const response = await fetch('/api/admin/document-types', {
        method: editingDocumentType ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success(editingDocumentType ? 'Tipo atualizado!' : 'Tipo criado!')
        setIsDialogOpen(false)
        resetForm()
        fetchDocumentTypes()
      } else {
        const error = await response.json()
        const message = error.error || 'Erro ao salvar tipo'
        setFormError(message)
        toast.error(message)
      }
    } catch (error) {
      setFormError('Erro ao salvar tipo')
      toast.error('Erro ao salvar tipo')
    } finally {
      setIsSaving(false)
    }
  }

  const handleEdit = (documentType: any) => {
    setEditingDocumentType(documentType)
    setValueManuallyEdited(true)
    setFormError('')
    setFormData({
      label: documentType.label,
      value: documentType.value,
      orderIndex: documentType.orderIndex,
      isActive: documentType.isActive
    })
    setIsDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/admin/document-types?id=${deleteTarget.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Tipo excluído!')
        setDeleteTarget(null)
        fetchDocumentTypes()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao excluir tipo')
      }
    } catch (error) {
      toast.error('Erro ao excluir tipo')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleToggleActive = async (documentType: any) => {
    try {
      const response = await fetch('/api/admin/document-types', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: documentType.id, isActive: !documentType.isActive })
      })

      if (response.ok) {
        toast.success(documentType.isActive ? 'Tipo desativado!' : 'Tipo ativado!')
        fetchDocumentTypes()
      }
    } catch (error) {
      toast.error('Erro ao alterar status')
    }
  }

  const handleReorder = async (documentType: any, direction: 'up' | 'down') => {
    const currentIndex = documentTypes.findIndex((item) => item.id === documentType.id)
    if (direction === 'up' && currentIndex === 0) return
    if (direction === 'down' && currentIndex === documentTypes.length - 1) return

    const swapWith = direction === 'up'
      ? documentTypes[currentIndex - 1]
      : documentTypes[currentIndex + 1]

    try {
      await Promise.all([
        fetch('/api/admin/document-types', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: documentType.id, orderIndex: swapWith.orderIndex })
        }),
        fetch('/api/admin/document-types', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: swapWith.id, orderIndex: documentType.orderIndex })
        })
      ])
      fetchDocumentTypes()
    } catch (error) {
      toast.error('Erro ao reordenar tipos')
    }
  }

  return (
    <Card className="border-sky-100 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-100 p-2.5">
              <Briefcase className="h-5 w-5 text-sky-600" />
            </div>
            <div>
              <CardTitle className="text-lg">Tipos de Documento</CardTitle>
              <p className="text-xs text-gray-500">
                Cadastro global usado no registro de documentos em todas as etapas da sessão.
              </p>
            </div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open)
            if (!open) {
              resetForm()
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-sky-600 hover:bg-sky-700">
                <Plus className="h-4 w-4 mr-2" />
                Novo Tipo
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-sky-600" />
                  {editingDocumentType ? 'Editar Tipo de Documento' : 'Novo Tipo de Documento'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nome de exibição *</label>
                  <Input
                    value={formData.label}
                    maxLength={100}
                    onChange={(e) => {
                      const label = e.target.value
                      setFormError('')
                      setFormData((prev) => ({
                        ...prev,
                        label,
                        value: valueManuallyEdited ? prev.value : slugifyValue(label)
                      }))
                    }}
                    placeholder="Ex: Requerimento, Ata Anterior, Ofício"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">Código interno *</label>
                    <button
                      type="button"
                      disabled={!formData.label}
                      onClick={() => setFormData((prev) => ({ ...prev, value: slugifyValue(prev.label) }))}
                      className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 disabled:cursor-not-allowed disabled:text-gray-300"
                    >
                      <Sparkles className="h-3 w-3" />
                      Gerar do nome
                    </button>
                  </div>
                  <Input
                    value={formData.value}
                    maxLength={60}
                    onChange={(e) => {
                      setValueManuallyEdited(true)
                      setFormError('')
                      setFormData({
                        ...formData,
                        value: e.target.value.toUpperCase().replace(/\s+/g, '_')
                      })
                    }}
                    placeholder="Ex: REQUERIMENTO"
                  />
                  <p className="text-xs text-gray-500">
                    Identificador salvo no documento. Use letras maiúsculas, números e underscore.
                  </p>
                </div>

                <div className="rounded-lg border border-dashed bg-gray-50/60 p-3">
                  <p className="mb-2 text-xs font-medium text-gray-500">Prévia do tipo</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-gray-800">
                      {formData.label.trim() || 'Nome do tipo'}
                    </h4>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {formData.value || 'CODIGO'}
                    </Badge>
                    {!formData.isActive && (
                      <Badge variant="outline" className="text-gray-500">Inativo</Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div className="pr-4">
                    <p className="text-sm font-medium">Disponível no cadastro de documentos</p>
                    <p className="text-xs text-gray-500">
                      {formData.isActive
                        ? 'O tipo aparecerá para seleção.'
                        : 'O tipo ficará oculto, sem afetar documentos já criados.'}
                    </p>
                  </div>
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                </div>

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isSaving}
                    className="bg-sky-600 hover:bg-sky-700"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    {editingDocumentType ? 'Salvar alterações' : 'Criar tipo'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-gray-200 bg-white text-gray-600">
            {documentTypes.length} {documentTypes.length === 1 ? 'tipo' : 'tipos'}
          </Badge>
          <Badge variant="outline" className="border-green-200 bg-green-50 text-green-700">
            <CheckCircle className="h-3 w-3 mr-1" />
            {activeCount} {activeCount === 1 ? 'ativo' : 'ativos'}
          </Badge>
          {inactiveCount > 0 && (
            <Badge variant="outline" className="border-gray-200 bg-gray-50 text-gray-500">
              {inactiveCount} {inactiveCount === 1 ? 'inativo' : 'inativos'}
            </Badge>
          )}
        </div>

        {documentTypes.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome ou código..."
                className="pl-9"
              />
            </div>
            <div className="inline-flex rounded-lg border bg-white p-1">
              {([
                { id: 'all', label: 'Todos' },
                { id: 'active', label: 'Ativos' },
                { id: 'inactive', label: 'Inativos' }
              ] as const).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setStatusFilter(option.id)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    statusFilter === option.id
                      ? 'bg-sky-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : documentTypes.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <div className="rounded-full bg-sky-50 p-3">
              <Briefcase className="h-6 w-6 text-sky-500" />
            </div>
            <div>
              <p className="font-medium text-gray-700">Nenhum tipo de documento cadastrado</p>
              <p className="text-sm text-gray-500">Crie o primeiro tipo para usá-lo nos documentos.</p>
            </div>
            <Button
              onClick={() => {
                resetForm()
                setIsDialogOpen(true)
              }}
              className="bg-sky-600 hover:bg-sky-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Novo Tipo
            </Button>
          </div>
        ) : filteredDocumentTypes.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-gray-500">
            Nenhum tipo encontrado para “{searchTerm}”.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredDocumentTypes.map((item) => {
              const fullIndex = documentTypes.findIndex((type) => type.id === item.id)
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 transition-colors',
                    item.isActive
                      ? 'bg-white hover:border-sky-200 hover:bg-sky-50/40'
                      : 'bg-gray-50 opacity-75'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
                        item.isActive ? 'bg-sky-100 text-sky-700' : 'bg-gray-200 text-gray-500'
                      )}
                    >
                      {item.label.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate font-semibold text-gray-800">{item.label}</h4>
                        <Badge variant="outline" className="font-mono text-[11px]">{item.value}</Badge>
                        {!item.isActive && (
                          <Badge variant="outline" className="text-gray-500">Inativo</Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">
                        Posição {fullIndex + 1} de {documentTypes.length}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Switch
                      checked={item.isActive}
                      onCheckedChange={() => handleToggleActive(item)}
                      aria-label={item.isActive ? 'Desativar tipo' : 'Ativar tipo'}
                    />
                    <div className="mx-1 h-6 w-px bg-gray-200" />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleReorder(item, 'up')}
                      disabled={fullIndex === 0}
                      title="Mover para cima"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleReorder(item, 'down')}
                      disabled={fullIndex === documentTypes.length - 1}
                      title="Mover para baixo"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      className="text-red-600 hover:bg-red-50"
                      title="Excluir tipo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tipo de documento?</AlertDialogTitle>
            <AlertDialogDescription>
              O tipo <strong>{deleteTarget?.label}</strong> ({deleteTarget?.value}) será removido
              permanentemente. Documentos já criados com esse código não são afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault()
                confirmDelete()
              }}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

// Componente para gerenciar Fases da Sessão
function FasesTab() {
  const [phases, setPhases] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingPhase, setEditingPhase] = useState<any>(null)
  const [formData, setFormData] = useState({
    name: '',
    color: '#6366f1',
    orderIndex: 0,
    isActive: true,
    hasVoting: false
  })

  useEffect(() => {
    fetchPhases()
  }, [])

  const fetchPhases = async () => {
    try {
      const response = await fetch('/api/admin/phases')
      if (response.ok) {
        const data = await response.json()
        setPhases(data)
      }
    } catch (error) {
      console.error('Erro ao carregar fases:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error('Nome da fase é obrigatório')
      return
    }

    try {
      const body = editingPhase
        ? { id: editingPhase.id, ...formData }
        : formData

      const response = await fetch('/api/admin/phases', {
        method: editingPhase ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success(editingPhase ? 'Fase atualizada!' : 'Fase criada!')
        setIsDialogOpen(false)
        setEditingPhase(null)
        setFormData({ name: '', color: '#6366f1', orderIndex: phases.length, isActive: true, hasVoting: false })
        fetchPhases()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao salvar fase')
      }
    } catch (error) {
      toast.error('Erro ao salvar fase')
    }
  }

  const handleEdit = (phase: any) => {
    setEditingPhase(phase)
    setFormData({
      name: phase.name,
      color: phase.color,
      orderIndex: phase.orderIndex,
      isActive: phase.isActive,
      hasVoting: phase.hasVoting || false
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (phase: any) => {
    if (phase.isDefault) {
      toast.error('Fases padrão não podem ser excluídas')
      return
    }
    if (!confirm(`Tem certeza que deseja excluir a fase "${phase.name}"?`)) return

    try {
      const response = await fetch(`/api/admin/phases?id=${phase.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Fase excluída!')
        fetchPhases()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao excluir fase')
      }
    } catch (error) {
      toast.error('Erro ao excluir fase')
    }
  }

  const handleReorder = async (phase: any, direction: 'up' | 'down') => {
    const idx = phases.findIndex(p => p.id === phase.id)
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === phases.length - 1) return

    const swapWith = direction === 'up' ? phases[idx - 1] : phases[idx + 1]

    try {
      await Promise.all([
        fetch('/api/admin/phases', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: phase.id, orderIndex: swapWith.orderIndex })
        }),
        fetch('/api/admin/phases', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: swapWith.id, orderIndex: phase.orderIndex })
        })
      ])
      fetchPhases()
    } catch (error) {
      toast.error('Erro ao reordenar fases')
    }
  }

  const handleToggleActive = async (phase: any) => {
    try {
      const response = await fetch('/api/admin/phases', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: phase.id, isActive: !phase.isActive })
      })

      if (response.ok) {
        toast.success(phase.isActive ? 'Fase desativada!' : 'Fase ativada!')
        fetchPhases()
      }
    } catch (error) {
      toast.error('Erro ao alterar status')
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-fuchsia-600" />
            Gerenciamento de Fases da Sessão
          </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open)
            if (!open) {
              setEditingPhase(null)
              setFormData({ name: '', color: '#6366f1', orderIndex: phases.length, isActive: true, hasVoting: false })
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-fuchsia-600 hover:bg-fuchsia-700">
                <Plus className="h-4 w-4 mr-2" />
                Nova Fase
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingPhase ? 'Editar Fase' : 'Criar Nova Fase'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Nome da Fase *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Intervalo, Ordem Extraordinária..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Cor</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {PHASE_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData({ ...formData, color })}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${formData.color === color ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer border"
                    />
                    <Input
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      placeholder="#6366f1"
                      className="w-32"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="phaseActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="phaseActive" className="text-sm">Fase ativa (aparece no controle de fases)</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="phaseVoting"
                    checked={formData.hasVoting}
                    onChange={(e) => setFormData({ ...formData, hasVoting: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="phaseVoting" className="text-sm">Permite votação nesta fase (habilita deliberação de matérias)</label>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button onClick={handleSubmit} className="bg-fuchsia-600 hover:bg-fuchsia-700">
                    <Save className="h-4 w-4 mr-2" />
                    {editingPhase ? 'Salvar' : 'Criar'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">Carregando...</div>
        ) : (
          <div className="space-y-2">
            {phases.map((phase, idx) => (
              <div
                key={phase.id}
                className={`flex items-center justify-between p-4 rounded-lg border ${phase.isActive ? 'bg-white' : 'bg-gray-50 opacity-60'}`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: phase.color }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">{phase.name}</h4>
                      {phase.isDefault && (
                        <Badge className="bg-gray-200 text-gray-700 text-xs">Padrão</Badge>
                      )}
                      {!phase.isActive && (
                        <Badge variant="outline" className="text-gray-500">Inativa</Badge>
                      )}
                      {phase.hasVoting && (
                        <Badge className="bg-green-100 text-green-700 text-xs flex items-center gap-1">
                          <Vote className="h-3 w-3" />
                          Votação
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Ordem: {phase.orderIndex}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleReorder(phase, 'up')}
                    disabled={idx === 0}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleReorder(phase, 'down')}
                    disabled={idx === phases.length - 1}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleEdit(phase)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleActive(phase)}
                    className={phase.isActive ? 'text-orange-500' : 'text-green-600'}
                  >
                    {phase.isActive ? 'Desativar' : 'Ativar'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(phase)}
                    disabled={phase.isDefault}
                    className={phase.isDefault ? 'text-gray-300 cursor-not-allowed' : 'text-red-600 hover:bg-red-50'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {phases.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nenhuma fase cadastrada
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Componente para gerenciar Vereadores
function VereadoresTab() {
  const [users, setUsers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    nickname: '',
    email: '',
    password: '',
    role: 'COUNCILOR' as string,
    party: '',
    photoUrl: '',
    partyLogoUrl: ''
  })

  // Função para fazer upload de imagem
  const handleImageUpload = async (file: File, type: 'photo' | 'logo') => {
    if (type === 'photo') setUploadingPhoto(true)
    else setUploadingLogo(true)

    try {
      // 1. Obter URL de upload presigned
      const presignedRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type
        })
      })

      if (!presignedRes.ok) {
        const error = await presignedRes.json()
        throw new Error(error.error || 'Erro ao gerar URL de upload')
      }

      const { uploadUrl, publicUrl } = await presignedRes.json()

      // 2. Fazer upload
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file
      })

      if (!uploadRes.ok) {
        throw new Error('Erro ao fazer upload da imagem')
      }

      // 3. Atualizar o formulário com a URL pública
      if (type === 'photo') {
        setFormData(prev => ({ ...prev, photoUrl: publicUrl }))
      } else {
        setFormData(prev => ({ ...prev, partyLogoUrl: publicUrl }))
      }

      toast.success('Imagem enviada com sucesso!')
    } catch (error: any) {
      toast.error(error.message || 'Erro ao enviar imagem')
    } finally {
      if (type === 'photo') setUploadingPhoto(false)
      else setUploadingLogo(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        setUsers(data)
      }
    } catch (error) {
      console.error('Erro ao carregar usuários:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.email || (!editingUser && !formData.password)) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const url = '/api/users'
      const method = editingUser ? 'PATCH' : 'POST'
      const body = editingUser 
        ? { id: editingUser.id, ...formData, password: formData.password || undefined }
        : formData

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success(editingUser ? 'Usuário atualizado!' : 'Usuário cadastrado!')
        setIsDialogOpen(false)
        setEditingUser(null)
        setFormData({ fullName: '', nickname: '', email: '', password: '', role: 'COUNCILOR', party: '', photoUrl: '', partyLogoUrl: '' })
        fetchUsers()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao salvar usuário')
      }
    } catch (error) {
      toast.error('Erro ao salvar usuário')
    }
  }

  const handleEdit = (user: any) => {
    setEditingUser(user)
    setFormData({
      fullName: user.fullName,
      nickname: user.nickname || '',
      email: user.email,
      password: '',
      role: user.role,
      party: user.party || '',
      photoUrl: user.photoUrl || '',
      partyLogoUrl: user.partyLogoUrl || ''
    })
    setIsDialogOpen(true)
  }

  const handleToggleActive = async (user: any) => {
    try {
      const response = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, isActive: !user.isActive })
      })

      if (response.ok) {
        toast.success(user.isActive ? 'Usuário desativado!' : 'Usuário ativado!')
        fetchUsers()
      }
    } catch (error) {
      toast.error('Erro ao alterar status')
    }
  }

  const handleDeleteUser = async (user: any) => {
    if (!confirm(`Tem certeza que deseja excluir permanentemente "${getDisplayName(user)}"? Esta ação não pode ser desfeita.`)) return

    try {
      const response = await fetch(`/api/users?id=${user.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Usuário excluído permanentemente!')
        fetchUsers()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao excluir usuário')
      }
    } catch (error) {
      toast.error('Erro ao excluir usuário')
    }
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN': return <Badge className="bg-red-500">Administrador</Badge>
      case 'PRESIDENT': return <Badge className="bg-purple-500">Presidente</Badge>
      case 'COUNCILOR': return <Badge className="bg-blue-500">Vereador</Badge>
      default: return <Badge>{role}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Cadastro e Gestão de Vereadores
          </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open)
            if (!open) {
              setEditingUser(null)
              setFormData({ fullName: '', nickname: '', email: '', password: '', role: 'COUNCILOR', party: '', photoUrl: '', partyLogoUrl: '' })
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 w-full lg:w-auto">
                <UserPlus className="h-4 w-4 mr-2" />
                Novo Usuário
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100vw-2rem)] max-h-[85dvh] overflow-y-auto p-4 sm:p-6">
              <DialogHeader>
                <DialogTitle>{editingUser ? 'Editar Usuário' : 'Cadastrar Novo Usuário'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Nome Completo *</label>
                  <Input
                    value={formData.fullName}
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                    placeholder="Ex: João da Silva Santos"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email *</label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="Ex: joao.silva@camara.gov.br"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Senha {editingUser ? '(deixe em branco para manter)' : '*'}
                  </label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Função *</label>
                  <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COUNCILOR">Vereador</SelectItem>
                      <SelectItem value="PRESIDENT">Presidente</SelectItem>
                      <SelectItem value="ADMIN">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Campos específicos para vereadores e presidente */}
                {(formData.role === 'COUNCILOR' || formData.role === 'PRESIDENT') && (
                  <>
                    <div className="border-t pt-4 mt-2">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Informações do Vereador</h4>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Apelido</label>
                      <Input
                        value={formData.nickname}
                        onChange={(e) => setFormData({...formData, nickname: e.target.value})}
                        placeholder="Ex: Professor João"
                        maxLength={60}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Nome exibido nos cards do painel e da votação. Sem apelido, usa o nome completo.
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Partido</label>
                      <Input
                        value={formData.party}
                        onChange={(e) => setFormData({...formData, party: e.target.value.toUpperCase()})}
                        placeholder="Ex: PSD, MDB, PT"
                        maxLength={20}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Foto do Vereador</label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          value={formData.photoUrl}
                          onChange={(e) => setFormData({...formData, photoUrl: e.target.value})}
                          placeholder="URL da foto ou faça upload"
                          className="flex-1"
                        />
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleImageUpload(file, 'photo')
                            }}
                          />
                          <Button type="button" variant="outline" size="icon" disabled={uploadingPhoto} asChild>
                            <span>
                              {uploadingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            </span>
                          </Button>
                        </label>
                      </div>
                      {formData.photoUrl && (
                        <div className="mt-2 flex items-center gap-2">
                          <img 
                            src={formData.photoUrl} 
                            alt="Preview" 
                            className="w-12 h-12 rounded-full object-cover border"
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                          />
                          <span className="text-xs text-green-600">✓ Preview da foto</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium">Logo do Partido</label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          value={formData.partyLogoUrl}
                          onChange={(e) => setFormData({...formData, partyLogoUrl: e.target.value})}
                          placeholder="URL do logo ou faça upload"
                          className="flex-1"
                        />
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleImageUpload(file, 'logo')
                            }}
                          />
                          <Button type="button" variant="outline" size="icon" disabled={uploadingLogo} asChild>
                            <span>
                              {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            </span>
                          </Button>
                        </label>
                      </div>
                      {formData.partyLogoUrl && (
                        <div className="mt-2 flex items-center gap-2">
                          <img 
                            src={formData.partyLogoUrl} 
                            alt="Logo Partido" 
                            className="w-8 h-8 object-contain border rounded"
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                          />
                          <span className="text-xs text-green-600">✓ Preview do logo</span>
                        </div>
                      )}
                    </div>
                  </>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
                    {editingUser ? 'Salvar Alterações' : 'Cadastrar'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">Carregando...</div>
        ) : (
          <div className="space-y-3">
            {users.filter(user => user.isActive).map((user) => (
              <div key={user.id} className="p-4 rounded-lg border bg-white">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Foto do usuário */}
                    <div className="relative flex-shrink-0">
                      {user.photoUrl ? (
                        <img 
                          src={user.photoUrl} 
                          alt={getDisplayName(user)}
                          className="w-14 h-14 rounded-full object-cover border-2 border-blue-300 shadow-sm"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                            const fallback = e.currentTarget.nextElementSibling as HTMLElement
                            if (fallback) fallback.style.display = 'flex'
                          }}
                        />
                      ) : null}
                      <div className={`w-14 h-14 rounded-full bg-blue-100 items-center justify-center ${user.photoUrl ? 'hidden' : 'flex'}`}>
                        <User className="h-7 w-7 text-blue-600" />
                      </div>
                      {/* Logo do partido sobreposto */}
                      {user.partyLogoUrl && (
                        <img 
                          src={user.partyLogoUrl} 
                          alt={user.party || ''} 
                          className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full object-contain bg-white border border-gray-200 shadow-sm"
                          onError={(e) => e.currentTarget.style.display = 'none'}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold break-words">{getDisplayName(user)}</h4>
                        {getRoleBadge(user.role)}
                        {user.party && (
                          <Badge variant="outline" className="text-gray-700 border-gray-400 bg-gray-50 font-medium">
                            {user.party}
                          </Badge>
                        )}
                      </div>
                      {user.nickname && (
                        <p className="text-sm text-gray-500 break-words">{user.fullName}</p>
                      )}
                      <p className="text-sm text-gray-500 break-words">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 xl:flex xl:w-auto xl:flex-wrap">
                    <Button variant="outline" size="sm" className="w-full justify-center xl:w-auto" onClick={() => handleEdit(user)}>
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="w-full justify-center text-orange-500 hover:text-orange-700 xl:w-auto"
                      onClick={() => handleToggleActive(user)}
                    >
                      Desativar
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="col-span-2 w-full justify-center text-red-600 hover:text-red-800 border-red-200 hover:bg-red-50 xl:col-span-1 xl:w-auto"
                      onClick={() => handleDeleteUser(user)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Excluir
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {users.filter(user => user.isActive).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nenhum vereador ativo cadastrado
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Componente para gerenciar Sessões
function SessoesTab() {
  const [sessions, setSessions] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSession, setEditingSession] = useState<any>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    scheduledAt: '',
    quorum: 7
  })

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/admin/sessions')
      if (response.ok) {
        const data = await response.json()
        setSessions(data)
      }
    } catch (error) {
      console.error('Erro ao carregar sessões:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!formData.title || !formData.scheduledAt) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      const url = '/api/admin/sessions'
      const method = editingSession ? 'PATCH' : 'POST'
      const body = editingSession 
        ? { id: editingSession.id, ...formData }
        : formData

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success(editingSession ? 'Sessão atualizada!' : 'Sessão criada!')
        setIsDialogOpen(false)
        setEditingSession(null)
        setFormData({ title: '', description: '', scheduledAt: '', quorum: 7 })
        fetchSessions()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao salvar sessão')
      }
    } catch (error) {
      toast.error('Erro ao salvar sessão')
    }
  }

  const handleEdit = (session: any) => {
    setEditingSession(session)
    setFormData({
      title: session.title,
      description: session.description || '',
      scheduledAt: new Date(session.scheduledAt).toISOString().slice(0, 16),
      quorum: session.quorum
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (sessionId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta sessão?')) return

    try {
      const response = await fetch(`/api/admin/sessions?id=${sessionId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Sessão excluída!')
        fetchSessions()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao excluir sessão')
      }
    } catch (error) {
      toast.error('Erro ao excluir sessão')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SCHEDULED': return <Badge className="bg-blue-500">Agendada</Badge>
      case 'PEQUENO_EXPEDIENTE': return <Badge className="bg-yellow-500">Peq. Expediente</Badge>
      case 'GRANDE_EXPEDIENTE': return <Badge className="bg-orange-500">Gr. Expediente</Badge>
      case 'ORDEM_DO_DIA': return <Badge className="bg-purple-500">Ordem do Dia</Badge>
      case 'CONSIDERACOES_FINAIS': return <Badge className="bg-indigo-500">Considerações</Badge>
      case 'TRIBUNA_LIVE': return <Badge className="bg-pink-500">Tribuna Livre</Badge>
      case 'CLOSED': return <Badge className="bg-gray-500">Encerrada</Badge>
      default: return <Badge>{status}</Badge>
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-green-600" />
            Cadastro e Gestão de Sessões
          </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open)
            if (!open) {
              setEditingSession(null)
              setFormData({ title: '', description: '', scheduledAt: '', quorum: 7 })
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700">
                <Plus className="h-4 w-4 mr-2" />
                Nova Sessão
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingSession ? 'Editar Sessão' : 'Criar Nova Sessão'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Título da Sessão *</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Ex: Sessão Ordinária"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Descrição</label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Descrição opcional da sessão..."
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Data e Hora *</label>
                  <Input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => setFormData({...formData, scheduledAt: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Quórum Mínimo</label>
                  <Input
                    type="number"
                    min={1}
                    value={formData.quorum}
                    onChange={(e) => setFormData({...formData, quorum: parseInt(e.target.value) || 7})}
                  />
                  <p className="text-xs text-gray-500 mt-1">Número mínimo de vereadores para quórum</p>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button onClick={handleSubmit} className="bg-green-600 hover:bg-green-700">
                    {editingSession ? 'Salvar Alterações' : 'Criar Sessão'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">Carregando...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhuma sessão cadastrada. Clique em &quot;Nova Sessão&quot; para criar.
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div key={session.id} className="p-4 rounded-lg border bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                      <Gavel className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{session.title}</h4>
                        {session.sessionNumber && (
                          <Badge variant="outline">Nº {session.sessionNumber}</Badge>
                        )}
                        {getStatusBadge(session.status)}
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatDate(session.scheduledAt)} • Quórum: {session.quorum}
                      </p>
                      {session.description && (
                        <p className="text-sm text-gray-400 mt-1">{session.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/roteiro/${session.id}`}>
                        <BookOpen className="h-4 w-4 mr-1" />
                        Roteiro
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleEdit(session)}>
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    {session.status === 'SCHEDULED' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-red-500 hover:text-red-700"
                        onClick={() => handleDelete(session.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Excluir
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const router = useRouter()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [currentSession, setCurrentSession] = useState<any>(null)
  const [sessionPhase, setSessionPhase] = useState('SCHEDULED')
  // Guarda contra respostas fora de ordem no polling (evita reverter a fase exibida)
  const sessionRequestIdRef = useRef(0)
  const [documents, setDocuments] = useState<any[]>([])
  const [readingDocument, setReadingDocument] = useState<string | null>(null)
  const [timerActive, setTimerActive] = useState(false)
  const [timerDuration, setTimerDuration] = useState(300) // 5 minutos
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [attendanceData, setAttendanceData] = useState<{
    presentCount: number
    totalCount: number
    hasQuorum: boolean
    quorum: number
    attendances: any[]
  }>({ presentCount: 0, totalCount: 0, hasQuorum: false, quorum: 7, attendances: [] })
  const [uploadingDocumentPdf, setUploadingDocumentPdf] = useState(false)
  const [activeVoting, setActiveVoting] = useState<any>(null)
  const [isAttendanceJustificationOpen, setIsAttendanceJustificationOpen] = useState(false)
  const [selectedAttendance, setSelectedAttendance] = useState<any>(null)
  const [absenceJustification, setAbsenceJustification] = useState('')
  
  // Estados para o modal de adicionar documento
  const [isAddDocumentOpen, setIsAddDocumentOpen] = useState(false)
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(null)
  const [documentPhase, setDocumentPhase] = useState('')
  const [availableSessions, setAvailableSessions] = useState<any[]>([]) // Lista de sessões disponíveis
  const [documentForm, setDocumentForm] = useState({
    title: '',
    type: '',
    content: '',
    sessionId: '',
    attachmentName: '',
    attachmentPath: '',
    attachmentUrl: '',
    attachmentMimeType: '',
    selectedAuthors: [] as string[] // IDs dos vereadores selecionados
  })
  const [councilorsForDocument, setCouncilorsForDocument] = useState<any[]>([]) // Lista de vereadores para o checkbox
  
  // Estados para criação de sessão
  const [isCreateSessionOpen, setIsCreateSessionOpen] = useState(false)
  const [isSelectSessionOpen, setIsSelectSessionOpen] = useState(false)
  const [scheduledSessions, setScheduledSessions] = useState<any[]>([])
  const [sessionForm, setSessionForm] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0]
  })

  const [phaseHistory, setPhaseHistory] = useState<{
    phases: any[];
    summary: { totalPhases: number; totalDurationMs: number; totalDurationHuman: string } | null;
  } | null>(null)
  const [phaseHistoryLoading, setPhaseHistoryLoading] = useState(false)
  const [phaseHistorySessionId, setPhaseHistorySessionId] = useState<string | null>(null)

  // Estado para fases customizadas (Controle das Fases dinâmico)
  const [phases, setPhases] = useState<any[]>([])
  const [documentTypes, setDocumentTypes] = useState<any[]>([])

  const fetchPhases = async () => {
    try {
      const response = await fetch('/api/admin/phases')
      if (response.ok) {
        const data = await response.json()
        setPhases(data.filter((p: any) => p.isActive))
      }
    } catch (error) {
      console.error('Erro ao carregar fases:', error)
    }
  }

  const fetchDocumentTypes = async () => {
    try {
      const response = await fetch('/api/admin/document-types')
      if (response.ok) {
        const data = await response.json()
        setDocumentTypes(data)
      }
    } catch (error) {
      console.error('Erro ao carregar tipos de documento:', error)
    }
  }

  const getAvailableDocumentTypes = () => {
    return documentTypes.filter((item: any) => item.isActive)
  }

  const getDocumentTypeLabel = (typeValue: string) => {
    const documentType = documentTypes.find((item: any) => item.value === typeValue)
    return documentType?.label || typeValue
  }

  const phaseColorClass = (phase: string) => {
    switch (phase) {
      case 'SCHEDULED': return 'bg-blue-500'
      case 'PEQUENO_EXPEDIENTE': return 'bg-yellow-500'
      case 'GRANDE_EXPEDIENTE': return 'bg-orange-500'
      case 'ORDEM_DO_DIA': return 'bg-purple-500'
      case 'CONSIDERACOES_FINAIS': return 'bg-indigo-500'
      case 'TRIBUNA_LIVE': return 'bg-pink-500'
      case 'CLOSED': return 'bg-gray-500'
      default: return 'bg-slate-500'
    }
  }

  const phaseLabel = (phase: string) => {
    switch (phase) {
      case 'SCHEDULED': return 'Agendada'
      case 'PEQUENO_EXPEDIENTE': return 'Pequeno Expediente'
      case 'GRANDE_EXPEDIENTE': return 'Grande Expediente'
      case 'ORDEM_DO_DIA': return 'Ordem do Dia'
      case 'CONSIDERACOES_FINAIS': return 'Considerações Finais'
      case 'TRIBUNA_LIVE': return 'Tribuna Livre'
      case 'CLOSED': return 'Encerrada'
      default: return phase
    }
  }

  const fetchPhaseHistory = async (sessionId: string) => {
    setPhaseHistoryLoading(true)
    setPhaseHistorySessionId(sessionId)
    try {
      const res = await fetch(`/api/sessions/${sessionId}/phases`)
      if (res.ok) {
        const data = await res.json()
        setPhaseHistory({ phases: data.phases, summary: data.summary || null })
      }
    } catch (error) {
      console.error('Erro ao buscar histórico de fases:', error)
    } finally {
      setPhaseHistoryLoading(false)
    }
  }

  useEffect(() => {
    const sid = currentSession?.id
    if (!sid) {
      setPhaseHistory(null)
      setPhaseHistorySessionId(null)
      return
    }
    fetchPhaseHistory(sid)
    const interval = setInterval(() => fetchPhaseHistory(sid), 5000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSession?.id])

  // Buscar dados reais da sessão
  useEffect(() => {
    fetchSessionData()
    fetchPhases()
    fetchDocumentTypes()
    
    // Polling mais eficiente para o admin
    const interval = setInterval(fetchSessionData, 2000) // 2 segundos
    const phasesInterval = setInterval(fetchPhases, 10000) // 10 segundos para fases
    const documentTypesInterval = setInterval(fetchDocumentTypes, 15000)
    return () => {
      clearInterval(interval)
      clearInterval(phasesInterval)
      clearInterval(documentTypesInterval)
    }
  }, [])

  const fetchSessionData = async () => {
    // Guarda contra respostas fora de ordem: só a requisição mais recente
    // pode atualizar o estado, evitando reverter a fase exibida para a anterior.
    const requestId = ++sessionRequestIdRef.current
    try {
      // Todas as requisições em paralelo: evita o waterfall sequencial que
      // multiplicava a latência por 5 a cada ciclo de polling.
      const [response, docsResponse, attendanceResponse, votingResponse, sessionsResponse] = await Promise.all([
        fetch('/api/public/current-session'),
        fetch('/api/session/documents'),
        fetch('/api/public/attendance'),
        fetch('/api/admin/voting'),
        fetch('/api/admin/sessions')
      ])

      // Descarta o lote inteiro se já existir uma requisição mais recente em andamento
      if (requestId !== sessionRequestIdRef.current) return

      if (response.ok) {
        const data = await response.json()
        if (data) {
          setCurrentSession(data)
          setSessionPhase(data.currentPhase || data.status)
          setTimerActive(!!data.timer?.isActive)
        }
      }

      // Documentos da sessão ativa
      if (docsResponse.ok) {
        const docsData = await docsResponse.json()
        setDocuments(docsData)
      }

      // Status da chamada de presença
      if (attendanceResponse.ok) {
        const attData = await attendanceResponse.json()
        if (attData) {
          setAttendanceOpen(attData.isAttendanceOpen)
          setAttendanceData({
            presentCount: attData.presentCount || 0,
            totalCount: attData.totalCount || 0,
            hasQuorum: attData.hasQuorum || false,
            quorum: attData.quorum || 7,
            attendances: attData.attendances || []
          })
        }
      }

      // Votação ativa
      if (votingResponse.ok) {
        const votingData = await votingResponse.json()
        setActiveVoting(votingData.activeVoting)
      }

      // Sessões agendadas
      if (sessionsResponse.ok) {
        const sessionsData = await sessionsResponse.json()
        const scheduled = sessionsData.filter((s: any) => s.status === 'SCHEDULED')
        setScheduledSessions(scheduled)
      }
    } catch (error) {
      console.error('Erro ao buscar dados da sessão:', error)
    }
  }

  // Buscar lista de vereadores para o formulário de documento
  const fetchCouncilorsForDocument = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        // Filtrar apenas vereadores e presidente
        const councilors = data.filter((u: any) => u.role === 'COUNCILOR' || u.role === 'PRESIDENT')
        setCouncilorsForDocument(councilors)
      }
    } catch (error) {
      console.error('Erro ao buscar vereadores:', error)
    }
  }

  // Buscar lista de sessões disponíveis
  const fetchAvailableSessions = async () => {
    try {
      const response = await fetch('/api/admin/sessions')
      if (response.ok) {
        const data = await response.json()
        // Filtrar sessões encerradas (CLOSED) para não aparecerem na seleção
        const activeSessions = data.filter((session: any) => session.status !== 'CLOSED')
        setAvailableSessions(activeSessions)
      }
    } catch (error) {
      console.error('Erro ao buscar sessões:', error)
    }
  }

  // Buscar dados quando o modal de documento abrir
  useEffect(() => {
    if (isAddDocumentOpen) {
      fetchCouncilorsForDocument()
      fetchAvailableSessions()
      fetchDocumentTypes()
    }
  }, [isAddDocumentOpen])

  const handleDocumentPdfUpload = async (file: File) => {
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Envie um arquivo PDF válido')
      return
    }

    setUploadingDocumentPdf(true)

    try {
      const presignedRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          category: 'document'
        })
      })

      if (!presignedRes.ok) {
        const error = await presignedRes.json()
        throw new Error(error.error || 'Erro ao gerar URL de upload do PDF')
      }

      const { uploadUrl, publicUrl, cloud_storage_path } = await presignedRes.json()

      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file
      })

      if (!uploadRes.ok) {
        throw new Error('Erro ao fazer upload do PDF')
      }

      setDocumentForm(prev => ({
        ...prev,
        attachmentName: file.name,
        attachmentPath: cloud_storage_path,
        attachmentUrl: publicUrl,
        attachmentMimeType: file.type
      }))

      toast.success('PDF enviado com sucesso!')
    } catch (error: any) {
      toast.error(error.message || 'Erro ao enviar PDF')
    } finally {
      setUploadingDocumentPdf(false)
    }
  }

  const openAttendanceJustification = (attendance: any) => {
    setSelectedAttendance(attendance)
    setAbsenceJustification(attendance.absenceJustification || '')
    setIsAttendanceJustificationOpen(true)
  }

  const handleSaveAttendanceJustification = async () => {
    if (!currentSession?.id || !selectedAttendance?.user?.id) return

    if (!absenceJustification.trim()) {
      toast.error('Informe a justificativa da falta')
      return
    }

    try {
      toast.loading('Salvando justificativa...', { id: 'attendance-justification' })

      const response = await fetch('/api/admin/attendance-justification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: currentSession.id,
          userId: selectedAttendance.user.id,
          justification: absenceJustification
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao salvar justificativa')
      }

      toast.success('Falta justificada com sucesso!', { id: 'attendance-justification' })
      setIsAttendanceJustificationOpen(false)
      setSelectedAttendance(null)
      setAbsenceJustification('')
      await fetchSessionData()
    } catch (error: any) {
      toast.error(error.message || 'Erro ao salvar justificativa', { id: 'attendance-justification' })
    }
  }

  const handleRemoveAttendanceJustification = async (attendance: any) => {
    if (!currentSession?.id || !attendance?.user?.id) return

    try {
      toast.loading('Removendo justificativa...', { id: 'attendance-justification-remove' })

      const response = await fetch(`/api/admin/attendance-justification?sessionId=${currentSession.id}&userId=${attendance.user.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao remover justificativa')
      }

      toast.success('Justificativa removida com sucesso!', { id: 'attendance-justification-remove' })
      await fetchSessionData()
    } catch (error: any) {
      toast.error(error.message || 'Erro ao remover justificativa', { id: 'attendance-justification-remove' })
    }
  }

  const startPhase = async (phase: string, navigateToTab: boolean = false) => {
    const phaseNames: Record<string, string> = {
      'PEQUENO_EXPEDIENTE': 'Pequeno Expediente',
      'GRANDE_EXPEDIENTE': 'Grande Expediente',
      'ORDEM_DO_DIA': 'Ordem do Dia',
      'CONSIDERACOES_FINAIS': 'Considerações Finais',
      'TRIBUNA_LIVE': 'Tribuna Livre',
      'CLOSED': 'Encerrada',
      'Pequeno Expediente': 'Pequeno Expediente',
      'Grande Expediente': 'Grande Expediente',
      'Ordem do Dia': 'Ordem do Dia',
      'Considerações Finais': 'Considerações Finais',
      'Tribuna Livre': 'Tribuna Livre',
      'Encerrada': 'Encerrada'
    }

    // Mapeamento de fases para tabs do menu (chaves e nomes em PT)
    const phaseToTab: Record<string, string> = {
      'PEQUENO_EXPEDIENTE': 'pequeno',
      'GRANDE_EXPEDIENTE': 'grande',
      'ORDEM_DO_DIA': 'ordem',
      'CONSIDERACOES_FINAIS': 'consideracoes',
      'TRIBUNA_LIVE': 'tribuna',
      'Pequeno Expediente': 'pequeno',
      'Grande Expediente': 'grande',
      'Ordem do Dia': 'ordem',
      'Considerações Finais': 'consideracoes',
      'Tribuna Livre': 'tribuna'
    }
    
    toast.loading(`Iniciando ${phaseNames[phase] || phase}...`, { id: 'phase-change' })
    
    try {
      const response = await fetch('/api/session/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: phase })
      })
      
      if (response.ok) {
        setSessionPhase(phase)
        await fetchSessionData()
        toast.success(`✅ Fase "${phaseNames[phase] || phase}" iniciada com sucesso!`, { 
          id: 'phase-change',
          duration: 3000
        })
        
        // Navegar para a tab correspondente se solicitado
        if (navigateToTab && phaseToTab[phase]) {
          setActiveTab(phaseToTab[phase])
        }
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao mudar fase'}`, { id: 'phase-change' })
      }
    } catch (error) {
      console.error('Erro ao iniciar fase:', error)
      toast.error('❌ Erro de conexão ao mudar fase', { id: 'phase-change' })
    }
  }

  // Função para navegar diretamente para a gestão de uma fase
  const goToPhaseManagement = (phase: string) => {
    const phaseToTab: Record<string, string> = {
      'PEQUENO_EXPEDIENTE': 'pequeno',
      'GRANDE_EXPEDIENTE': 'grande',
      'ORDEM_DO_DIA': 'ordem',
      'CONSIDERACOES_FINAIS': 'consideracoes',
      'TRIBUNA_LIVE': 'tribuna'
    }
    if (phaseToTab[phase]) {
      setActiveTab(phaseToTab[phase])
    }
  }

  // Controlar qual documento está sendo lido no painel
  const setDocumentReading = async (documentId: string, isReading: boolean) => {
    try {
      toast.loading(isReading ? 'Exibindo documento no painel...' : 'Parando exibição...', { id: 'doc-reading' })
      
      const response = await fetch('/api/admin/set-reading-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, isReading })
      })
      
      if (response.ok) {
        setReadingDocument(isReading ? documentId : null)
        toast.success(isReading ? '✓ Documento exibido no painel!' : '✓ Exibição encerrada!', { id: 'doc-reading' })
        fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao controlar exibição', { id: 'doc-reading' })
      }
    } catch (error) {
      console.error('Erro ao definir documento em leitura:', error)
      toast.error('Erro ao controlar exibição do documento', { id: 'doc-reading' })
    }
  }

  // Mover documento para Ordem do Dia
  const handleMoveToOrdemDoDia = async (documentId: string, documentTitle: string) => {
    try {
      toast.loading(`Movendo "${documentTitle}" para Ordem do Dia...`, { id: 'move-ordem' })
      
      const response = await fetch('/api/admin/move-to-ordem-dia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId })
      })

      if (response.ok) {
        const data = await response.json()
        toast.success('✓ Documento movido para Ordem do Dia!', { id: 'move-ordem', duration: 4000 })
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao mover documento', { id: 'move-ordem' })
      }
    } catch (error) {
      console.error('Erro ao mover documento:', error)
      toast.error('Erro ao processar solicitação', { id: 'move-ordem' })
    }
  }

  // Enviar documento para o Grande Expediente
  const handleMoveToGrandeExpediente = async (documentId: string, documentTitle: string) => {
    try {
      toast.loading(`Enviando "${documentTitle}" para o Grande Expediente...`, { id: 'move-grande' })

      const response = await fetch('/api/admin/move-to-grande-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId })
      })

      if (response.ok) {
        toast.success('✓ Documento enviado para o Grande Expediente!', { id: 'move-grande', duration: 4000 })
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao enviar documento', { id: 'move-grande' })
      }
    } catch (error) {
      console.error('Erro ao enviar documento para o Grande Expediente:', error)
      toast.error('Erro ao processar solicitação', { id: 'move-grande' })
    }
  }

  // Remover documento da Ordem do Dia
  const handleRemoveFromOrdemDoDia = async (documentId: string, documentTitle: string) => {
    if (!confirm(`Deseja remover "${documentTitle}" da Ordem do Dia?`)) {
      return
    }

    try {
      toast.loading('Removendo documento...', { id: 'remove-ordem' })
      
      const response = await fetch('/api/admin/move-to-ordem-dia', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId })
      })

      if (response.ok) {
        toast.success('Documento removido da Ordem do Dia!', { id: 'remove-ordem' })
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao remover documento', { id: 'remove-ordem' })
      }
    } catch (error) {
      console.error('Erro ao remover documento:', error)
      toast.error('Erro ao processar solicitação', { id: 'remove-ordem' })
    }
  }

  // Controlar timer
  const handleTimerControl = async (action: 'start' | 'stop', phase?: string) => {
    try {
      const response = await fetch('/api/admin/timer-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: currentSession?.id,
          action,
          duration: timerDuration,
          phase: phase || 'CONSIDERAÇÕES FINAIS'
        })
      })
      if (response.ok) {
        setTimerActive(action === 'start')
        await fetchSessionData()
      }
    } catch (error) {
      console.error('Erro ao controlar timer:', error)
    }
  }

  // Criar nova sessão
  const handleCreateSession = async () => {
    try {
      toast.loading('🔄 Criando nova sessão...', { id: 'create-session' })
      
      const response = await fetch('/api/admin/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionForm)
      })
      
      if (response.ok) {
        const result = await response.json()
        toast.success('✅ Sessão criada com sucesso!', { id: 'create-session' })
        setIsCreateSessionOpen(false)
        setSessionForm({
          title: '',
          date: new Date().toISOString().split('T')[0]
        })
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao criar sessão'}`, { id: 'create-session' })
      }
    } catch (error) {
      console.error('Erro ao criar sessão:', error)
      toast.error('❌ Erro de conexão ao criar sessão', { id: 'create-session' })
    }
  }

  // Controlar sessão (iniciar/encerrar)
  const handleSessionControl = async (action: 'start' | 'end', sessionId?: string) => {
    const targetId = sessionId || currentSession?.id
    if (!targetId) return

    try {
      const response = await fetch('/api/admin/session-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: targetId,
          action
        })
      })
      if (response.ok) {
        const result = await response.json()
        toast.success(result.message)
        setIsSelectSessionOpen(false) // Fechar modal se estiver aberto
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erro ao controlar sessão')
      }
    } catch (error) {
      console.error('Erro ao controlar sessão:', error)
      toast.error('Erro ao controlar sessão')
    }
  }

  const handleStartSessionClick = () => {
    if (scheduledSessions.length === 0) {
      toast.error('Não há sessões agendadas para iniciar')
      return
    }

    if (scheduledSessions.length === 1) {
      handleSessionControl('start', scheduledSessions[0].id)
    } else {
      setIsSelectSessionOpen(true)
    }
  }

  // Controlar chamada de presença
  const handleAttendanceControl = async (action: 'start' | 'end') => {
    if (!currentSession?.id) return

    try {
      const actionText = action === 'start' ? 'Iniciando' : 'Encerrando'
      toast.loading(`⚡ ${actionText} chamada de presença...`, { id: 'attendance-control' })
      
      const response = await fetch('/api/admin/attendance-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: currentSession.id,
          action
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        setAttendanceOpen(action === 'start')
        await fetchSessionData()
        
        if (action === 'start') {
          toast.success('📋 Chamada aberta! Ela pode permanecer disponível durante toda a sessão para chegada tardia.', {
            id: 'attendance-control',
            duration: 4000
          })
          
          if (confirm('Deseja abrir o painel público para acompanhar as presenças?')) {
            window.open('/painel', '_blank')
          }
        } else {
          toast.success('✅ Chamada de presença encerrada com sucesso!', { id: 'attendance-control' })
        }
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao controlar chamada'}`, { id: 'attendance-control' })
      }
    } catch (error) {
      console.error('Erro ao controlar chamada:', error)
      toast.error('❌ Erro de conexão ao controlar chamada', { id: 'attendance-control' })
    }
  }

  const getPhaseTitle = (phase: string) => {
    const phases: Record<string, string> = {
      'SCHEDULED': 'Agendada',
      'PEQUENO_EXPEDIENTE': 'Pequeno Expediente', 
      'GRANDE_EXPEDIENTE': 'Grande Expediente',
      'ORDEM_DO_DIA': 'Ordem do Dia',
      'CONSIDERACOES_FINAIS': 'Considerações Finais',
      'TRIBUNA_LIVE': 'Tribuna Livre',
      'CLOSED': 'Encerrada'
    }
    return phases[phase] || phase
  }

  const handleStartVoting = async (matterId: string) => {
    // Confirmar antes de iniciar a votação
    if (!confirm('Deseja iniciar a votação desta matéria? A votação será exibida no painel público.')) {
      return
    }

    try {
      toast.loading('⚡ Iniciando votação e sincronizando painel...', { id: 'voting-start' })
      
      const requestBody = {
        action: 'start',
        type: 'matter',
        itemId: matterId
      }
      
      const response = await fetch('/api/admin/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      })

      if (response.ok) {
        const result = await response.json()
        
        // Feedback aprimorado
        toast.success('🗳️ Votação iniciada! O painel público foi atualizado automaticamente.', { 
          id: 'voting-start',
          duration: 4000 
        })
        
        // Atualizar dados do admin em segundo plano (não bloqueia o usuário)
        fetchSessionData()
        
        // Abrir painel público automaticamente se solicitado
        if (confirm('Deseja abrir o painel público para acompanhar a votação?')) {
          window.open('/painel', '_blank')
        }
        
      } else {
        const errorText = await response.text()
        console.error('❌ Erro da API (texto bruto):', errorText)
        
        let error
        try {
          error = JSON.parse(errorText)
          console.error('❌ Erro da API (JSON):', error)
        } catch {
          error = { error: errorText || `Erro HTTP ${response.status}` }
        }
        
        toast.error(`❌ ${error.error || 'Erro ao iniciar votação'} (Status: ${response.status})`, { 
          id: 'voting-start',
          duration: 6000 
        })
      }
    } catch (error) {
      console.error('❌ Erro completo:', error)
      toast.error(`❌ Erro de conexão: ${error instanceof Error ? error.message : 'Erro desconhecido'}`, { 
        id: 'voting-start',
        duration: 6000 
      })
    }
  }

  const handleEndVoting = async (type: 'matter' | 'document', itemId: string, itemTitle: string) => {
    // Confirmar antes de encerrar a votação
    if (!confirm(`Deseja ENCERRAR a votação "${itemTitle}"? Esta ação não pode ser desfeita e o resultado será calculado automaticamente.`)) {
      return
    }

    try {
      toast.loading('Encerrando votação...', { id: 'voting-end' })
      
      const response = await fetch('/api/admin/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'end',
          type,
          itemId 
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        toast.success('✅ Votação encerrada com sucesso! Resultado calculado.', { id: 'voting-end' })
        
        // Enviar resultado ao painel público e atualizar dados em segundo plano
        showVotingResult(result, itemTitle)
        fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao encerrar votação'}`, { id: 'voting-end' })
      }
    } catch (error) {
      toast.error('❌ Erro de conexão ao encerrar votação', { id: 'voting-end' })
    }
  }

  const showVotingResult = async (result: any, title: string) => {
    // Enviar resultado para o painel público por alguns segundos
    try {
      const response = await fetch('/api/admin/show-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          result: {
            ...result,
            title
          }
        })
      })
      
      if (response.ok) {
        toast.success('📊 Resultado enviado para o painel público por 10 segundos')
      }
    } catch (error) {
      console.error('Erro ao mostrar resultado no painel público:', error)
    }
  }

  const handleViewHistory = () => {
    router.push('/historico')
  }

  const handleViewDocument = async (_docId: string, docTitle: string, docContent?: string, attachmentUrl?: string) => {
    if (attachmentUrl) {
      window.open(attachmentUrl, '_blank', 'noopener,noreferrer')
      return
    }

    // Criar um modal de visualização ou abrir uma nova janela
    const content = docContent || `Conteúdo do documento: ${docTitle}\n\nEste é um documento da sessão legislativa que será exibido no painel público quando selecionado.`
    
    const newWindow = window.open('', '_blank', 'width=800,height=600')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Visualizar: ${docTitle}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
              h1 { color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
              .content { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <h1>${docTitle}</h1>
            <div class="content">
              <pre style="white-space: pre-wrap;">${content}</pre>
            </div>
            <button onclick="window.close()" style="margin-top: 20px; padding: 10px 20px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Fechar</button>
          </body>
        </html>
      `)
      newWindow.document.close()
    }
  }

  const handleViewMatter = async (matterId: string, matterTitle: string) => {
    // Visualizar uma matéria específica
    const content = `Matéria: ${matterTitle}\n\nDescrição: Esta é uma matéria legislativa em tramitação na Câmara de Vereadores.\n\nStatus: Aguardando votação\n\nEsta matéria será submetida à aprovação dos vereadores presentes na sessão.`
    
    const newWindow = window.open('', '_blank', 'width=800,height=600')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Matéria: ${matterTitle}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
              h1 { color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px; }
              .content { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 20px; }
              .voting-info { background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 15px; border-left: 4px solid #f59e0b; }
            </style>
          </head>
          <body>
            <h1>${matterTitle}</h1>
            <div class="content">
              <pre style="white-space: pre-wrap;">${content}</pre>
            </div>
            <div class="voting-info">
              <strong>⚠️ Informação de Votação:</strong><br>
              Esta matéria pode ser submetida à votação pelos vereadores presentes na sessão.
            </div>
            <button onclick="window.close()" style="margin-top: 20px; padding: 10px 20px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Fechar</button>
          </body>
        </html>
      `)
      newWindow.document.close()
    }
  }

  const handleVoteDocument = async (docId: string, isSecret = false) => {
    // Confirmar antes de iniciar a votação do documento
    const confirmMessage = isSecret
      ? 'Deseja iniciar a VOTAÇÃO SECRETA deste documento? O voto de cada vereador NÃO será exibido no painel público nem nos relatórios — apenas a contagem total.'
      : 'Deseja iniciar a votação deste documento? A votação será exibida no painel público.'
    if (!confirm(confirmMessage)) {
      return
    }

    try {
      toast.loading(isSecret ? '🔒 Iniciando votação secreta...' : 'Iniciando votação do documento...', { id: 'doc-voting-start' })
      
      const response = await fetch('/api/admin/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          type: 'document',
          itemId: docId,
          isSecret
        })
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(
          isSecret
            ? '🔒 Votação secreta iniciada! Verifique o painel público.'
            : '✅ Votação de documento iniciada! Verifique o painel público.',
          { id: 'doc-voting-start' }
        )
        await fetchSessionData() // Atualizar dados
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao iniciar votação do documento'}`, { id: 'doc-voting-start' })
      }
    } catch (error) {
      toast.error('❌ Erro de conexão ao iniciar votação do documento', { id: 'doc-voting-start' })
      console.error('Erro:', error)
    }
  }

  const handleAddDocument = (phase: string) => {
    const availableTypes = getAvailableDocumentTypes()
    
    setDocumentPhase(phase)
    setEditingDocumentId(null)
    const initialType = availableTypes[0]?.value || ''

    setDocumentForm({
      title: '',
      type: initialType,
      content: '',
      sessionId: currentSession?.id || '',
      attachmentName: '',
      attachmentPath: '',
      attachmentUrl: '',
      attachmentMimeType: '',
      selectedAuthors: []
    })

    if (availableTypes.length === 0) {
      toast.error('Cadastre ao menos um tipo de documento para esta fase antes de continuar')
      setActiveTab('tipos-documento')
      return
    }

    setIsAddDocumentOpen(true)
  }

  const handleEditDocument = (doc: any) => {
    const authorNames = typeof doc.author === 'string'
      ? doc.author.split(',').map((name: string) => name.trim()).filter(Boolean)
      : []

    setEditingDocumentId(doc.id)
    setDocumentPhase(doc.phase || '')
    setDocumentForm({
      title: doc.title || '',
      type: doc.type || '',
      content: doc.content || '',
      sessionId: currentSession?.id || '',
      attachmentName: doc.attachmentName || '',
      attachmentPath: '',
      attachmentUrl: doc.attachmentUrl || '',
      attachmentMimeType: doc.attachmentMimeType || '',
      selectedAuthors: councilorsForDocument
        .filter((councilor) => authorNames.includes(councilor.fullName))
        .map((councilor) => councilor.id)
    })

    setIsAddDocumentOpen(true)
  }

  const handleDeleteDocument = async (documentId: string, documentTitle: string) => {
    if (!confirm(`Tem certeza que deseja excluir o documento "${documentTitle}"? Esta ação não pode ser desfeita.`)) {
      return
    }

    try {
      toast.loading('Excluindo documento...', { id: 'delete-document' })

      const response = await fetch(`/api/admin/documents?id=${documentId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('🗑️ Documento excluído com sucesso!', { id: 'delete-document' })
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao excluir documento'}`, { id: 'delete-document' })
      }
    } catch (error) {
      console.error('Erro ao excluir documento:', error)
      toast.error('❌ Erro de conexão ao excluir documento', { id: 'delete-document' })
    }
  }

  const handleSaveDocument = async () => {
    const isEditing = Boolean(editingDocumentId)

    // Validação básica
    if (!documentForm.title || !documentForm.type) {
      toast.error('Por favor, preencha título e tipo')
      return
    }

    if (!isEditing && !documentForm.sessionId) {
      toast.error('Por favor, selecione a sessão')
      return
    }

    if (!isEditing && !documentForm.content.trim() && !documentForm.attachmentUrl) {
      toast.error('Informe um resumo/conteúdo ou anexe um PDF')
      return
    }

    try {
      toast.loading(isEditing ? 'Atualizando documento...' : 'Salvando documento...', { id: 'save-document' })
      
      // Converter IDs selecionados em nomes dos autores
      const authorNames = documentForm.selectedAuthors
        .map(id => councilorsForDocument.find(c => c.id === id)?.fullName)
        .filter(Boolean)
        .join(', ')
      
      const response = await fetch('/api/admin/documents', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEditing ? {
          id: editingDocumentId,
          title: documentForm.title,
          type: documentForm.type,
          content: documentForm.content,
          author: authorNames || null
        } : {
          title: documentForm.title,
          type: documentForm.type,
          content: documentForm.content,
          author: authorNames || null, // null se não houver autores selecionados
          sessionId: documentForm.sessionId,
          phase: documentPhase,
          attachmentName: documentForm.attachmentName || null,
          attachmentPath: documentForm.attachmentPath || null,
          attachmentUrl: documentForm.attachmentUrl || null,
          attachmentMimeType: documentForm.attachmentMimeType || null
        })
      })

      if (response.ok) {
        toast.success(isEditing ? '✅ Documento atualizado com sucesso!' : '✅ Documento adicionado com sucesso!', { id: 'save-document' })
        
        // Resetar formulário e fechar modal
        resetDocumentForm()
        
        // Atualizar lista de documentos
        await fetchSessionData()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.error || 'Erro ao salvar documento'}`, { id: 'save-document' })
      }
    } catch (error) {
      console.error('Erro ao salvar documento:', error)
      toast.error('❌ Erro de conexão ao salvar documento', { id: 'save-document' })
    }
  }

  const resetDocumentForm = () => {
    setDocumentForm({
      title: '',
      type: '',
      content: '',
      sessionId: '',
      attachmentName: '',
      attachmentPath: '',
      attachmentUrl: '',
      attachmentMimeType: '',
      selectedAuthors: []
    })
    setDocumentPhase('')
    setEditingDocumentId(null)
    setIsAddDocumentOpen(false)
  }

  const handleApproveSpeech = (speechId: string) => {
    alert(`Aprovando solicitação de fala ID: ${speechId}`)
  }

  // Fases customizadas (não mapeadas para as fases padrão) viram itens de menu
  const customPhaseItems = phases
    .filter((phase: any) => phase.isActive && !toPhaseStatusKey(phase.name))
    .map((phase: any) => ({
      id: `phase:${phase.id}`,
      label: phase.name,
      icon: FolderOpen,
      color: 'text-slate-600'
    }))

  const relatoriosIndex = menuItems.findIndex((item) => item.id === 'relatorios')
  const sidebarMenuItems = [
    ...menuItems.slice(0, relatoriosIndex),
    ...customPhaseItems,
    ...menuItems.slice(relatoriosIndex)
  ]

  const activeTabInfo = sidebarMenuItems.find((item) => item.id === activeTab)

  // Fase em foco no Controle Principal e seus documentos
  const activePhaseKey = toPhaseStatusKey(sessionPhase)
  // Fase customizada ativa (nome fora do enum padrão)
  const activeCustomPhase =
    !activePhaseKey && sessionPhase
      ? phases.find((phase: any) => phase.name === sessionPhase)
      : undefined
  const activePhaseDocFilter = activePhaseKey ? PHASE_DOCUMENT_FILTERS[activePhaseKey] : undefined
  const activePhaseDocuments = activePhaseDocFilter
    ? documents.filter(activePhaseDocFilter)
    : activeCustomPhase
      ? documents.filter((doc: any) => doc.phase === activeCustomPhase?.name)
      : []

  // Ações de documento reutilizadas (Controle Principal)
  // Primários visíveis; secundários agrupados no menu de overflow para economizar espaço.
  const renderDocumentActions = (
    doc: any,
    options?: { phaseKey?: any; allowVoting?: boolean }
  ) => {
    const phaseKey = options?.phaseKey !== undefined ? options.phaseKey : activePhaseKey
    const allowVoting = options?.allowVoting ?? true
    const hasOrdemAction = phaseKey === 'PEQUENO_EXPEDIENTE' || phaseKey === 'GRANDE_EXPEDIENTE'
    const hasGrandeExpedienteAction = phaseKey === 'PEQUENO_EXPEDIENTE'
    const isActiveVotingDocument = activeVoting?.type === 'document' && activeVoting?.id === doc.id
    const alreadyVoted = doc.isApproved !== null
    const hasOverflowGroup =
      allowVoting || hasOrdemAction || hasGrandeExpedienteAction || phaseKey === 'ORDEM_DO_DIA'

    return (
      <>
        {/* Primários */}
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2 text-xs"
          title={doc.attachmentUrl ? 'Abrir PDF' : 'Ver documento'}
          onClick={() => handleViewDocument(doc.id, doc.title, doc.content, doc.attachmentUrl)}
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="ml-1 hidden sm:inline">{doc.attachmentUrl ? 'PDF' : 'Ver'}</span>
        </Button>

        {readingDocument === doc.id ? (
          <Button
            variant="destructive"
            size="sm"
            className="h-8 px-2 text-xs"
            title="Parar exibição no painel público"
            onClick={() => setDocumentReading(doc.id, false)}
          >
            <StopCircle className="h-3.5 w-3.5" />
            <span className="ml-1 hidden sm:inline">Parar</span>
          </Button>
        ) : (
          <Button
            size="sm"
            className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700"
            title="Mostrar no Painel Público"
            onClick={() => setDocumentReading(doc.id, true)}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span className="ml-1 hidden sm:inline">Painel</span>
          </Button>
        )}

        {allowVoting && (isActiveVotingDocument ? (
          <Button
            size="sm"
            className="h-8 px-2 text-xs bg-red-600 hover:bg-red-700"
            title="Encerrar votação"
            onClick={() => handleEndVoting('document', doc.id, doc.title)}
          >
            <StopCircle className="h-3.5 w-3.5" />
            <span className="ml-1 hidden sm:inline">Encerrar</span>
          </Button>
        ) : (
          <Button
            size="sm"
            className="h-8 px-2 text-xs bg-blue-600 hover:bg-blue-700"
            title={alreadyVoted ? 'Documento já votado' : 'Iniciar votação'}
            onClick={() => handleVoteDocument(doc.id)}
            disabled={alreadyVoted}
          >
            <Vote className="h-3.5 w-3.5" />
            <span className="ml-1 hidden sm:inline">{alreadyVoted ? 'Votado' : 'Votar'}</span>
          </Button>
        ))}

        {/* Overflow */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="h-8 w-8" title="Mais ações">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {allowVoting && (
              <DropdownMenuItem
                disabled={alreadyVoted || isActiveVotingDocument}
                onClick={() => handleVoteDocument(doc.id, true)}
              >
                <Lock className="mr-2 h-4 w-4" />
                Voto secreto
              </DropdownMenuItem>
            )}
            {hasOrdemAction && (
              <DropdownMenuItem onClick={() => handleMoveToOrdemDoDia(doc.id, doc.title)}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Para Ordem do Dia
              </DropdownMenuItem>
            )}
            {hasGrandeExpedienteAction && (
              <DropdownMenuItem onClick={() => handleMoveToGrandeExpediente(doc.id, doc.title)}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Para Grande Expediente
              </DropdownMenuItem>
            )}
            {phaseKey === 'ORDEM_DO_DIA' && (
              <DropdownMenuItem onClick={() => handleRemoveFromOrdemDoDia(doc.id, doc.title)}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Remover da Ordem do Dia
              </DropdownMenuItem>
            )}
            {hasOverflowGroup && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={() => handleEditDocument(doc)}>
              <Edit className="mr-2 h-4 w-4" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-red-600 focus:text-red-700"
              onClick={() => handleDeleteDocument(doc.id, doc.title)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>
    )
  }

  const renderSidebar = ({
    collapsed,
    showCollapseToggle,
    sticky,
    onNavigate,
  }: {
    collapsed: boolean
    showCollapseToggle: boolean
    sticky: boolean
    onNavigate?: () => void
  }) => (
    <div
      className={cn(
        "bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden",
        sticky && "sticky top-4"
      )}
    >
      <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-600">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-white" />
            <span className="font-semibold text-white text-sm">Menu Admin</span>
          </div>
        )}
        {showCollapseToggle && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-8 w-8 text-white hover:bg-white/20"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        )}
      </div>

      <nav className="p-2 space-y-1">
        {sidebarMenuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id

          if ((item as any).href) {
            return (
              <Link
                key={item.id}
                href={(item as any).href}
                onClick={onNavigate}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                  "hover:bg-gray-100 group",
                  isActive && "bg-blue-50 border border-blue-200 shadow-sm",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 flex-shrink-0 transition-colors",
                    item.color
                  )}
                />
                {!collapsed && (
                  <span
                    className={cn(
                      "text-sm font-medium transition-colors truncate",
                      "text-gray-600 group-hover:text-gray-900"
                    )}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            )
          }

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id)
                onNavigate?.()
              }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                "hover:bg-gray-100 group",
                isActive && "bg-blue-50 border border-blue-200 shadow-sm",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon
                className={cn(
                  "h-5 w-5 flex-shrink-0 transition-colors",
                  isActive ? item.color : "text-gray-500 group-hover:text-gray-700"
                )}
              />
              {!collapsed && (
                <span
                  className={cn(
                    "text-sm font-medium transition-colors truncate",
                    isActive
                      ? "text-gray-900"
                      : "text-gray-600 group-hover:text-gray-900"
                  )}
                >
                  {item.label}
                </span>
              )}
              {!collapsed && isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600" />
              )}
            </button>
          )
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 border-t border-gray-100 bg-gray-50/50">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onNavigate?.()
              window.open("/painel", "_blank")
            }}
            className="w-full justify-start gap-2 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            Abrir Painel Público
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="container max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Controle de Sessão - Administrador
          </h1>
          <p className="text-gray-600">
            Gestão completa das fases da sessão e controle do painel público
          </p>
        </div>

        {/* Session Status */}
        {!currentSession ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3 min-w-0">
                <Calendar className="h-6 w-6 text-yellow-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-yellow-900 mb-1">
                    Nenhuma sessão ativa
                  </h3>
                  <p className="text-sm text-yellow-700 mb-3">
                    Não há nenhuma sessão ativa no momento. Crie uma nova sessão para começar.
                  </p>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap gap-2">
                      <Dialog open={isCreateSessionOpen} onOpenChange={setIsCreateSessionOpen}>
                        <DialogTrigger asChild>
                          <Button className="bg-blue-600 hover:bg-blue-700">
                            <Plus className="h-4 w-4 mr-2" />
                            Criar Nova Sessão
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Criar Nova Sessão</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-1">
                                Título da Sessão (opcional)
                              </label>
                              <Input
                                value={sessionForm.title}
                                onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })}
                                placeholder="Deixe em branco para gerar automaticamente"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">
                                Data da Sessão
                              </label>
                              <Input
                                type="date"
                                value={sessionForm.date}
                                onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                              />
                            </div>
                            <Button 
                              onClick={handleCreateSession}
                              className="w-full"
                            >
                              Criar Sessão
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>

                      {scheduledSessions.length > 0 && (
                        <Button 
                          onClick={handleStartSessionClick}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Iniciar Sessão
                        </Button>
                      )}
                    </div>

                    <Dialog open={isSelectSessionOpen} onOpenChange={setIsSelectSessionOpen}>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Selecione uma Sessão para Iniciar</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                          {scheduledSessions.map((session) => (
                            <Button
                              key={session.id}
                              variant="outline"
                              className="w-full justify-start text-left h-auto py-3 px-4 hover:bg-green-50 hover:border-green-200"
                              onClick={() => handleSessionControl('start', session.id)}
                            >
                              <div className="flex items-center gap-3 w-full">
                                <Calendar className="h-5 w-5 text-green-600 flex-shrink-0" />
                                <div>
                                  <div className="font-semibold text-gray-900">
                                    {session.sessionNumber ? `Sessão ${session.sessionNumber} - ` : ''}{session.title}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Agendada para: {new Date(session.scheduledAt).toLocaleDateString('pt-BR')} às {new Date(session.scheduledAt).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
                                  </div>
                                </div>
                              </div>
                            </Button>
                          ))}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <Calendar className="h-5 w-5 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-blue-900">
                    {currentSession?.title || 'Sessão Nº ' + (currentSession?.sessionNumber || '001')}
                  </h3>
                  <p className="text-sm text-blue-700">
                    Fase atual: {getPhaseTitle(sessionPhase)} • Administrador controla todas as etapas
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant={sessionPhase === 'SCHEDULED' ? 'secondary' : 'default'}>
                  {getPhaseTitle(sessionPhase)}
                </Badge>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => window.open('/painel', '_blank')}
                  className="flex items-center gap-2"
                >
                  <Monitor className="h-4 w-4" />
                  Ver Painel Público
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Layout com Menu Lateral */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-3 pt-10">
                {renderSidebar({
                  collapsed: false,
                  showCollapseToggle: false,
                  sticky: false,
                  onNavigate: () => setMobileMenuOpen(false),
                })}
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-gray-900 truncate">
                {activeTabInfo?.label || "Menu"}
              </div>
              {currentSession && (
                <div className="text-xs text-gray-600 truncate">
                  {currentSession?.title ||
                    "Sessão Nº " + (currentSession?.sessionNumber || "001")}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6">
            <aside className={cn(
              "hidden md:block flex-shrink-0 transition-all duration-300 ease-in-out",
              sidebarCollapsed ? "w-16" : "w-64"
            )}>
              {renderSidebar({
                collapsed: sidebarCollapsed,
                showCollapseToggle: true,
                sticky: true,
              })}
            </aside>

            <main className="flex-1 min-w-0">
          {/* CONTROLE DO PAINEL PÚBLICO */}
          {activeTab === 'painel' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="h-5 w-5 text-blue-600" />
                  Controle do Painel Público
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Controle de Documentos em Leitura */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Documento sendo Exibido
                  </h4>
                  
                  <div className="grid gap-3">
                    {documents.map((doc) => (
                      <div key={doc.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 border rounded-lg">
                        <div className="min-w-0">
                          <h5 className="font-medium">{doc.title}</h5>
                          <p className="text-sm text-gray-600">{getDocumentTypeLabel(doc.type)} - {doc.author || 'Autor não informado'}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                          {readingDocument === doc.id ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDocumentReading(doc.id, false)}
                            >
                              <StopCircle className="h-4 w-4 mr-1" />
                              Parar Leitura
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDocumentReading(doc.id, true)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Exibir no Painel
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controle de Timer */}
                <div className="border-t pt-6 space-y-4">
                  <h4 className="text-lg font-semibold flex items-center gap-2">
                    <Timer className="h-5 w-5" />
                    Timer para Considerações Finais
                  </h4>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium">Duração (minutos):</label>
                      <Input
                        type="number"
                        value={Math.floor(timerDuration / 60)}
                        onChange={(e) => setTimerDuration(parseInt(e.target.value) * 60)}
                        className="w-20"
                        min="1"
                        max="30"
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      {!timerActive ? (
                        <Button
                          onClick={() => handleTimerControl('start')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Iniciar Timer
                        </Button>
                      ) : (
                        <Button
                          variant="destructive"
                          onClick={() => handleTimerControl('stop')}
                        >
                          <StopCircle className="h-4 w-4 mr-1" />
                          Parar Timer
                        </Button>
                      )}
                    </div>
                  </div>

                  {timerActive && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                      <p className="text-orange-800 font-medium">
                        ⏱️ Timer ativo no painel público - Considerações Finais
                      </p>
                    </div>
                  )}
                </div>

                {/* Status do Painel */}
                <div className="border-t pt-6">
                  <h4 className="text-lg font-semibold mb-3">Status Atual do Painel</h4>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <strong>Fase:</strong> {getPhaseTitle(sessionPhase)}
                      </div>
                      <div>
                        <strong>Documento:</strong> {readingDocument ? 'Em exibição' : 'Nenhum'}
                      </div>
                      <div>
                        <strong>Timer:</strong> {timerActive ? 'Ativo' : 'Parado'}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>}

          {/* VISÃO GERAL */}
          {activeTab === 'overview' && <div className="space-y-6">
            {/* Controle Principal da Sessão */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gavel className="h-5 w-5 text-blue-600" />
                  Controle Principal da Sessão
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  {/* Iniciar/Encerrar Sessão */}
                  {sessionPhase === 'SCHEDULED' ? (
                    <Button 
                      onClick={() => handleSessionControl('start')}
                      className="h-16 bg-green-600 hover:bg-green-700 flex flex-col items-center"
                      disabled={!currentSession}
                    >
                      <Play className="h-6 w-6 mb-1" />
                      <span className="text-sm">Iniciar Sessão</span>
                    </Button>
                  ) : (
                    <Button 
                      onClick={() => handleSessionControl('end')}
                      className="h-16 bg-red-600 hover:bg-red-700 flex flex-col items-center"
                      disabled={!currentSession}
                    >
                      <StopCircle className="h-6 w-6 mb-1" />
                      <span className="text-sm">Encerrar Sessão</span>
                    </Button>
                  )}
                  
                  {/* Controle de Quórum */}
                  {sessionPhase !== 'SCHEDULED' && sessionPhase !== 'CLOSED' && (
                    attendanceOpen ? (
                      <Button 
                        onClick={() => handleAttendanceControl('end')}
                        className="h-16 bg-orange-600 hover:bg-orange-700 flex flex-col items-center"
                      >
                        <CheckCircle className="h-6 w-6 mb-1" />
                        <span className="text-sm">Fechar Chamada</span>
                      </Button>
                    ) : (
                      <Button 
                        onClick={() => handleAttendanceControl('start')}
                        className="h-16 bg-blue-600 hover:bg-blue-700 flex flex-col items-center"
                      >
                        <Users className="h-6 w-6 mb-1" />
                        <span className="text-sm">Abrir Chamada</span>
                      </Button>
                    )
                  )}

                  {/* Ver Painel Público */}
                  <Button 
                    variant="outline"
                    onClick={() => window.open('/painel', '_blank')}
                    className="h-16 flex flex-col items-center hover:bg-gray-50"
                  >
                    <Monitor className="h-6 w-6 mb-1" />
                    <span className="text-sm">Ver Painel Público</span>
                  </Button>
                </div>

                {/* Status atual */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="bg-white">
                      Fase: {getPhaseTitle(sessionPhase)}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={attendanceOpen ? 'border-blue-200 bg-blue-50 text-blue-700' : 'bg-white'}
                    >
                      Chamada: {attendanceOpen ? 'Aberta' : 'Fechada'}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={timerActive ? 'border-orange-200 bg-orange-50 text-orange-700' : 'bg-white'}
                    >
                      Timer: {timerActive ? 'Ativo' : 'Parado'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    A chamada de presença pode ficar aberta durante toda a sessão para registrar vereadores que chegarem depois.
                  </p>
                </div>

                {/* Controle de Votação Ativa */}
                {activeVoting && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3 min-w-0">
                        <Vote className="h-6 w-6 text-red-600" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-red-800">
                            🗳️ VOTAÇÃO EM ANDAMENTO
                          </h3>
                          <p className="text-sm text-red-600">
                            {activeVoting.title} ({activeVoting.type === 'matter' ? 'Matéria' : 'Documento'})
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm">
                            <span className="text-green-700">✅ Favorável: {activeVoting.votes.yes}</span>
                            <span className="text-red-700">❌ Contrário: {activeVoting.votes.no}</span>
                            <span className="text-yellow-700">⚪ Abstenção: {activeVoting.votes.abstention}</span>
                            <span className="text-gray-700">Total: {activeVoting.votes.yes + activeVoting.votes.no + activeVoting.votes.abstention}/{activeVoting.totalVoters}</span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        onClick={() => handleEndVoting(activeVoting.type, activeVoting.id, activeVoting.title)}
                        className="bg-red-600 hover:bg-red-700 w-full sm:w-auto"
                      >
                        <StopCircle className="h-4 w-4 mr-1" />
                        Encerrar Votação
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Controle das Fases */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5 text-green-600" />
                  Controle das Fases da Sessão
                </CardTitle>
                <p className="text-sm text-gray-500 mt-1">Clique para iniciar a fase e ver seus documentos aqui mesmo</p>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {phases.map((phase: any) => {
                    const isClosed = phase.name === 'Encerrada' || phase.name === 'CLOSED'
                    const isActivePhase = sessionPhase === phase.name || sessionPhase === phase.name?.toUpperCase().replace(/\s+/g, '_')
                    const phaseKey = (phase.name || '').toUpperCase().replace(/\s+/g, '_').replace(/Ç/g, 'C').replace(/Ã/g, 'A').replace(/Õ/g, 'O').replace(/Á/g, 'A').replace(/É/g, 'E').replace(/Í/g, 'I').replace(/Ó/g, 'O').replace(/Ú/g, 'U')
                    const isClosedKey = phaseKey === 'CLOSED' || phase.name === 'Encerrada'
                    return (
                      <div
                        key={phase.id}
                        onClick={() => startPhase(isClosedKey ? 'CLOSED' : phase.name, false)}
                        className={`h-24 rounded-lg border-2 cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                          isActivePhase
                            ? 'border-opacity-100'
                            : 'bg-white border-gray-200 hover:bg-gray-50'
                        }`}
                        style={{
                          backgroundColor: isActivePhase ? `${phase.color}20` : undefined,
                          borderColor: isActivePhase ? phase.color : undefined
                        }}
                      >
                        {isClosedKey ? (
                          <CheckCircle className="h-6 w-6 text-gray-500" />
                        ) : (
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: phase.color }}
                          >
                            <Play className="h-3 w-3 text-white" />
                          </div>
                        )}
                        <span className={`font-medium text-sm ${isActivePhase ? '' : 'text-gray-700'}`}>
                          {phase.name}
                        </span>
                        {isActivePhase && !isClosedKey && (
                          <Badge className="text-[10px]" style={{ backgroundColor: phase.color }}>ATIVO</Badge>
                        )}
                      </div>
                    )
                  })}
                  {phases.length === 0 && (
                    <div className="col-span-full text-center py-8 text-gray-500">
                      Nenhuma fase ativa. Cadastre fases na aba &quot;Fases&quot;.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Controle de Inscrições — Considerações Finais / Tribuna Livre */}
            {(activePhaseKey === 'CONSIDERACOES_FINAIS' || activePhaseKey === 'TRIBUNA_LIVE') && (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {activePhaseKey === 'CONSIDERACOES_FINAIS' ? (
                          <MessageSquare className="h-5 w-5 text-green-600" />
                        ) : (
                          <Mic className="h-5 w-5 text-yellow-600" />
                        )}
                        {getPhaseTitle(activePhaseKey)} — Inscrições
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Abra, feche e gerencie os pronunciamentos desta fase sem sair do Controle Principal.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => goToPhaseManagement(activePhaseKey)}
                    >
                      <ArrowRight className="h-4 w-4 mr-1" />
                      Abrir gestão completa
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {activePhaseKey === 'CONSIDERACOES_FINAIS' ? <ConsideracoesFinaisTab /> : <TribunaLivreTab />}
                </CardContent>
              </Card>
            )}

            {/* Documentos da fase em foco */}
            {((activePhaseKey && PHASE_DOCUMENT_FILTERS[activePhaseKey]) || activeCustomPhase) && (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-600" />
                        Documentos — {activeCustomPhase ? activeCustomPhase.name : getPhaseTitle(activePhaseKey || '')}
                        <Badge variant="secondary" className="ml-1">{activePhaseDocuments.length}</Badge>
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Gerencie os documentos desta fase sem sair do Controle Principal da Sessão.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        activeCustomPhase
                          ? setActiveTab(`phase:${activeCustomPhase.id}`)
                          : goToPhaseManagement(activePhaseKey || '')
                      }
                    >
                      <ArrowRight className="h-4 w-4 mr-1" />
                      Abrir gestão completa
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {activePhaseDocuments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 border border-dashed rounded-md">
                      Nenhum documento cadastrado nesta fase.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                      {activePhaseDocuments.map((doc: any) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-lg border bg-white p-3 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="truncate text-sm font-semibold text-gray-900" title={doc.title}>
                              {doc.title}
                            </h4>
                            <p className="truncate text-xs text-gray-500">
                              {getDocumentTypeLabel(doc.type)}
                              {doc.author && ` · ${doc.author}`}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {renderDocumentActions(
                              doc,
                              activeCustomPhase
                                ? { phaseKey: null, allowVoting: Boolean(activeCustomPhase.hasVoting) }
                                : undefined
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-4 border-t mt-6">
                    <Button onClick={() => handleAddDocument(activeCustomPhase ? activeCustomPhase.name : activePhaseKey)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Adicionar Documento
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Histórico de Fases */}
            {currentSession && (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <HistoryIcon className="h-4 w-4 text-blue-600" />
                        Histórico de Fases da Sessão
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Registro de horários e duração de cada fase
                        {currentSession?.title && (
                          <span className="ml-1">· <strong>{currentSession.title}</strong> ({currentSession.sessionNumber || '-'})</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {phaseHistory?.summary && (
                        <Badge variant="outline" className="h-7">
                          <Clock className="h-3.5 w-3.5 mr-1.5 opacity-70" />
                          Total: {phaseHistory.summary.totalDurationHuman}
                          <span className="text-xs text-muted-foreground ml-2">
                            ({phaseHistory.summary.totalPhases} fase
                            {phaseHistory.summary.totalPhases === 1 ? '' : 's'})
                          </span>
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={phaseHistoryLoading || !currentSession?.id}
                        onClick={() => currentSession?.id && fetchPhaseHistory(currentSession.id)}
                      >
                        {phaseHistoryLoading ? (
                          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        ) : (
                          <Eye className="h-4 w-4 mr-1.5" />
                        )}
                        Atualizar
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {phaseHistoryLoading && !phaseHistory?.phases?.length && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                      <Loader2 className="h-4 w-4 animate-spin" /> Carregando histórico...
                    </div>
                  )}
                  {!phaseHistoryLoading && phaseHistory?.phases && phaseHistory.phases.length === 0 && (
                    <div className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-md">
                      Nenhum registro de fase para esta sessão ainda.
                    </div>
                  )}
                  {phaseHistory?.phases && phaseHistory.phases.length > 0 && (
                    <div className="rounded-md border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-12 text-xs">#</TableHead>
                            <TableHead className="text-xs">Fase</TableHead>
                            <TableHead className="text-right text-xs">Início</TableHead>
                            <TableHead className="text-right text-xs">Fim</TableHead>
                            <TableHead className="text-right text-xs w-36">Duração</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {phaseHistory.phases.map((p, idx) => (
                            <TableRow key={p.id}>
                              <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                              <TableCell>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`inline-block h-2.5 w-2.5 rounded-full ${phaseColorClass(p.phase)}`} />
                                  <span className="font-medium text-sm">{p.label || phaseLabel(p.phase)}</span>
                                  {p.isOpen && <Badge className="text-[10px] h-4 px-1.5 bg-green-600 hover:bg-green-700">EM ANDAMENTO</Badge>}
                                </div>
                              </TableCell>
                              <TableCell className="text-right text-xs tabular-nums whitespace-nowrap">
                                {new Date(p.startedAt).toLocaleString('pt-BR')}
                              </TableCell>
                              <TableCell className="text-right text-xs tabular-nums whitespace-nowrap">
                                {p.endedAt ? new Date(p.endedAt).toLocaleString('pt-BR') : <span className="text-muted-foreground">—</span>}
                              </TableCell>
                              <TableCell className="text-right text-xs tabular-nums font-medium">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3 opacity-60" />
                                  {p.durationHuman}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Stats Overview */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Vereadores</p>
                      <p className="text-2xl font-bold">{attendanceData.totalCount}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className={attendanceData.hasQuorum ? 'border-green-400 bg-green-50' : ''}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Presenças</p>
                      <p className="text-2xl font-bold">{attendanceData.presentCount}</p>
                      {attendanceData.hasQuorum && (
                        <p className="text-xs text-green-600 font-medium">✓ Quórum atingido</p>
                      )}
                    </div>
                    <CheckCircle className={`h-8 w-8 ${attendanceData.hasQuorum ? 'text-green-600' : 'text-gray-400'}`} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Matérias</p>
                      <p className="text-2xl font-bold">{documents.filter(PHASE_DOCUMENT_FILTERS.ORDEM_DO_DIA).length}</p>
                    </div>
                    <Vote className="h-8 w-8 text-red-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Status</p>
                      <p className={`text-xl font-bold ${sessionPhase === 'CLOSED' ? 'text-gray-500' : 'text-green-600'}`}>
                        {sessionPhase === 'CLOSED' ? 'Encerrada' : 'Ativo'}
                      </p>
                    </div>
                    <Activity className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {attendanceOpen && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    Gestão da Chamada
                  </CardTitle>
                  <p className="text-sm text-gray-500">
                    Justifique faltas durante a chamada aberta. Se o vereador marcar presença depois, a justificativa é removida automaticamente.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {attendanceData.attendances.map((attendance) => (
                      <div
                        key={attendance.id}
                        className={`rounded-xl border p-4 shadow-sm transition-colors ${
                          attendance.isPresent
                            ? 'border-green-200 bg-green-50'
                            : attendance.absenceJustification
                              ? 'border-amber-200 bg-amber-50'
                              : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-gray-900">{getDisplayName(attendance.user)}</h4>
                            <p className="text-xs text-gray-500">
                              {attendance.user.party || attendance.user.role}
                            </p>
                          </div>
                          <Badge
                            className={
                              attendance.isPresent
                                ? 'bg-green-600'
                                : attendance.absenceJustification
                                  ? 'bg-amber-500'
                                  : 'bg-gray-500'
                            }
                          >
                            {attendance.isPresent
                              ? 'Presente'
                              : attendance.absenceJustification
                                ? 'Falta Justificada'
                                : 'Ausente'}
                          </Badge>
                        </div>

                        {attendance.isPresent ? (
                          <p className="mt-3 text-sm text-green-700">
                            Presença registrada às{' '}
                            {attendance.arrivedAt
                              ? new Date(attendance.arrivedAt).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : '--:--'}
                          </p>
                        ) : attendance.absenceJustification ? (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-white/70 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
                              Justificativa
                            </p>
                            <p className="mt-1 text-sm text-gray-700">{attendance.absenceJustification}</p>
                          </div>
                        ) : (
                          <p className="mt-3 text-sm text-gray-600">
                            Ainda sem presença registrada e sem justificativa.
                          </p>
                        )}

                        {!attendance.isPresent && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant={attendance.absenceJustification ? 'outline' : 'default'}
                              onClick={() => openAttendanceJustification(attendance)}
                            >
                              {attendance.absenceJustification ? 'Editar justificativa' : 'Justificar falta'}
                            </Button>
                            {attendance.absenceJustification && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemoveAttendanceJustification(attendance)}
                              >
                                Remover
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>}

          {/* PEQUENO EXPEDIENTE */}
          {activeTab === 'pequeno' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Pequeno Expediente - Documentos Oficiais
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Documentos do Pequeno Expediente */}
                  {documents.filter(doc => (doc.phase === 'PEQUENO_EXPEDIENTE' || ['ATA_ANTERIOR', 'DISPENSA_ATA', 'COMUNICADO'].includes(doc.type))).map((doc) => (
                    <div key={doc.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg">
                      <div className="min-w-0">
                        <h4 className="font-medium">{doc.title}</h4>
                        <p className="text-sm text-gray-600">{getDocumentTypeLabel(doc.type)}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:justify-end">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleViewDocument(doc.id, doc.title, doc.content, doc.attachmentUrl)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {doc.attachmentUrl ? 'Abrir PDF' : 'Ver'}
                        </Button>
                        {readingDocument === doc.id ? (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDocumentReading(doc.id, false)}
                          >
                            <StopCircle className="h-4 w-4 mr-1" />
                            Parar Exibição
                          </Button>
                        ) : (
                          <Button 
                            size="sm"
                            onClick={() => setDocumentReading(doc.id, true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Monitor className="h-4 w-4 mr-1" />
                            Mostrar no Painel
                          </Button>
                        )}
                        {activeVoting?.type === 'document' && activeVoting?.id === doc.id ? (
                          <Button 
                            size="sm"
                            onClick={() => handleEndVoting('document', doc.id, doc.title)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <StopCircle className="h-4 w-4 mr-1" />
                            Encerrar Votação
                          </Button>
                        ) : (
                          <>
                            <Button 
                              size="sm"
                              onClick={() => handleVoteDocument(doc.id)}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <Vote className="h-4 w-4 mr-1" />
                              Votar
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => handleVoteDocument(doc.id, true)}
                              className="bg-indigo-600 hover:bg-indigo-700"
                            >
                              <Lock className="h-4 w-4 mr-1" />
                              Voto Secreto
                            </Button>
                          </>
                        )}
                        <Button 
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleMoveToGrandeExpediente(doc.id, doc.title)}
                        >
                          <ArrowRight className="h-4 w-4 mr-1" />
                          Para Grande Expediente
                        </Button>
                        <Button 
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700"
                          onClick={() => handleMoveToOrdemDoDia(doc.id, doc.title)}
                        >
                          <ArrowRight className="h-4 w-4 mr-1" />
                          Para Ordem do Dia
                        </Button>
                        <Button 
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditDocument(doc)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                        <Button 
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDeleteDocument(doc.id, doc.title)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="pt-4 border-t mt-6">
                  <Button onClick={() => handleAddDocument('PEQUENO_EXPEDIENTE')}>
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar Documento
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>}

          {/* GRANDE EXPEDIENTE */}
          {activeTab === 'grande' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Grande Expediente - Requerimentos e Projetos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Documentos do Grande Expediente */}
                  {documents.filter(doc => (doc.phase === 'GRANDE_EXPEDIENTE' || ['REQUERIMENTO', 'PROJETO', 'INDICACAO', 'MOCAO'].includes(doc.type) || doc.isGrandeExpediente)).map((doc) => (
                    <div key={doc.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg">
                      <div className="min-w-0">
                        <h4 className="font-medium">{doc.title}</h4>
                        <p className="text-sm text-gray-600">{getDocumentTypeLabel(doc.type)}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:justify-end">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleViewDocument(doc.id, doc.title, doc.content, doc.attachmentUrl)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {doc.attachmentUrl ? 'Abrir PDF' : 'Ver'}
                        </Button>
                        {readingDocument === doc.id ? (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDocumentReading(doc.id, false)}
                          >
                            <StopCircle className="h-4 w-4 mr-1" />
                            Parar Exibição
                          </Button>
                        ) : (
                          <Button 
                            size="sm"
                            onClick={() => setDocumentReading(doc.id, true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Monitor className="h-4 w-4 mr-1" />
                            Mostrar no Painel
                          </Button>
                        )}
                        {activeVoting?.type === 'document' && activeVoting?.id === doc.id ? (
                          <Button
                            size="sm"
                            onClick={() => handleEndVoting('document', doc.id, doc.title)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <StopCircle className="h-4 w-4 mr-1" />
                            Encerrar Votação
                          </Button>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleVoteDocument(doc.id)}
                              className="bg-blue-600 hover:bg-blue-700"
                              disabled={doc.isApproved !== null}
                            >
                              <Vote className="h-4 w-4 mr-1" />
                              {doc.isApproved !== null ? 'Votado' : 'Votar'}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleVoteDocument(doc.id, true)}
                              className="bg-indigo-600 hover:bg-indigo-700"
                              disabled={doc.isApproved !== null}
                            >
                              <Lock className="h-4 w-4 mr-1" />
                              Voto Secreto
                            </Button>
                          </>
                        )}
                        <Button 
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700"
                          onClick={() => handleMoveToOrdemDoDia(doc.id, doc.title)}
                        >
                          <ArrowRight className="h-4 w-4 mr-1" />
                          Para Ordem do Dia
                        </Button>
                        <Button 
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditDocument(doc)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                        <Button 
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDeleteDocument(doc.id, doc.title)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="pt-4 border-t mt-6">
                  <Button onClick={() => handleAddDocument('GRANDE_EXPEDIENTE')}>
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar Documento
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>}

          {/* ORDEM DO DIA */}
          {activeTab === 'ordem' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Vote className="h-5 w-5 text-red-600" />
                  Ordem do Dia - Documentos para Votação
                </CardTitle>
              </CardHeader>
              <CardContent>
                {documents.filter(PHASE_DOCUMENT_FILTERS.ORDEM_DO_DIA).length === 0 ? (
                  <div className="text-center py-12">
                    <Vote className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold mb-2 text-gray-600">Nenhum Documento na Ordem do Dia</h3>
                    <p className="text-gray-500">
                      Use o botão &quot;Para Ordem do Dia&quot; nos documentos do Pequeno ou Grande Expediente
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Documentos da Ordem do Dia */}
                    {documents.filter(PHASE_DOCUMENT_FILTERS.ORDEM_DO_DIA).map((doc) => (
                      <div key={doc.id} className="space-y-3 rounded-lg border bg-red-50 p-4">
                        <div className="min-w-0">
                          <h4 className="break-words text-base font-semibold leading-snug">{doc.title}</h4>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge className="shrink-0 bg-red-600">{getDocumentTypeLabel(doc.type)}</Badge>
                            {doc.author && (
                              <p className="text-sm text-gray-600">Autor: {doc.author}</p>
                            )}
                            {doc.isApproved !== null && (
                              <Badge
                                variant={doc.isApproved ? "default" : "destructive"}
                              >
                                {doc.isApproved ? '✓ Aprovado' : '✗ Rejeitado'}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 border-t border-red-200/70 pt-3">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewDocument(doc.id, doc.title, doc.content, doc.attachmentUrl)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            {doc.attachmentUrl ? 'Abrir PDF' : 'Ver'}
                          </Button>
                          {doc.attachmentUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(doc.attachmentUrl, '_blank', 'noopener,noreferrer')}
                            >
                              <ExternalLink className="h-4 w-4 mr-1" />
                              PDF
                            </Button>
                          )}
                          {readingDocument === doc.id ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDocumentReading(doc.id, false)}
                            >
                              <StopCircle className="h-4 w-4 mr-1" />
                              Parar Exibição
                            </Button>
                          ) : (
                            <Button 
                              size="sm"
                              onClick={() => setDocumentReading(doc.id, true)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Monitor className="h-4 w-4 mr-1" />
                              Mostrar no Painel
                            </Button>
                          )}
                          {activeVoting?.type === 'document' && activeVoting?.id === doc.id ? (
                            <Button 
                              size="sm"
                              onClick={() => handleEndVoting('document', doc.id, doc.title)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              <StopCircle className="h-4 w-4 mr-1" />
                              Encerrar Votação
                            </Button>
                          ) : (
                            <>
                              <Button 
                                size="sm"
                                onClick={() => handleVoteDocument(doc.id)}
                                className="bg-red-600 hover:bg-red-700"
                                disabled={doc.isApproved !== null}
                              >
                                <Vote className="h-4 w-4 mr-1" />
                                {doc.isApproved !== null ? 'Votado' : 'Votar'}
                              </Button>
                              <Button 
                                size="sm"
                                onClick={() => handleVoteDocument(doc.id, true)}
                                className="bg-indigo-600 hover:bg-indigo-700"
                                disabled={doc.isApproved !== null}
                              >
                                <Lock className="h-4 w-4 mr-1" />
                                Voto Secreto
                              </Button>
                            </>
                          )}
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveFromOrdemDoDia(doc.id, doc.title)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remover
                          </Button>
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditDocument(doc)}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Editar
                          </Button>
                          <Button 
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteDocument(doc.id, doc.title)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Excluir
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>}

          {/* CONSIDERAÇÕES FINAIS */}
          {activeTab === 'consideracoes' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-green-600" />
                  Considerações Finais - Solicitações de Fala
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ConsideracoesFinaisTab />
              </CardContent>
            </Card>
          </div>}

          {/* TRIBUNA LIVRE */}
          {activeTab === 'tribuna' && <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-5 w-5 text-yellow-600" />
                  Tribuna Livre - Manifestações Públicas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TribunaLivreTab />
              </CardContent>
            </Card>
          </div>}

          {/* GESTÃO DE VEREADORES */}
          {activeTab === 'vereadores' && <div className="space-y-6">
            <VereadoresTab />
          </div>}

          {/* GESTÃO DE SESSÕES */}
          {activeTab === 'sessoes' && <div className="space-y-6">
            <SessoesTab />
          </div>}

          {/* GESTÃO DE FASES */}
          {activeTab === 'fases' && <div className="space-y-6">
            <FasesTab />
          </div>}

          {/* GESTÃO DE TIPOS DE DOCUMENTO */}
          {activeTab === 'tipos-documento' && <div className="space-y-6">
            <DocumentTypesTab />
          </div>}

          {/* FASE CUSTOMIZADA — tela genérica (menu dinâmico) */}
          {activeTab.startsWith('phase:') && (() => {
            const phase = phases.find((p: any) => `phase:${p.id}` === activeTab)
            if (!phase) {
              return (
                <div className="space-y-6">
                  <Card>
                    <CardContent className="py-10 text-center text-gray-500">
                      Fase não encontrada.
                    </CardContent>
                  </Card>
                </div>
              )
            }

            const isActivePhase = sessionPhase === phase.name
            const phaseDocuments = documents.filter((doc: any) => doc.phase === phase.name)

            return (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-lg"
                          style={{ backgroundColor: phase.color }}
                        >
                          <FolderOpen className="h-5 w-5 text-white" />
                        </span>
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            {phase.name}
                            {isActivePhase && (
                              <Badge style={{ backgroundColor: phase.color }}>ATIVO</Badge>
                            )}
                          </CardTitle>
                          <p className="mt-1 text-sm text-gray-500">
                            Fase customizada
                            {phase.hasVoting ? ' · com votação' : ''}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => startPhase(phase.name)}
                        disabled={isActivePhase}
                        style={!isActivePhase ? { backgroundColor: phase.color } : undefined}
                      >
                        <Play className="mr-2 h-4 w-4" />
                        {isActivePhase ? 'Fase em andamento' : 'Iniciar esta fase'}
                      </Button>
                    </div>
                  </CardHeader>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5 text-blue-600" />
                          Documentos
                          <Badge variant="secondary">{phaseDocuments.length}</Badge>
                        </CardTitle>
                        <p className="mt-1 text-sm text-gray-500">
                          Documentos vinculados à fase {phase.name}.
                        </p>
                      </div>
                      <Button onClick={() => handleAddDocument(phase.name)}>
                        <Plus className="mr-1 h-4 w-4" />
                        Adicionar Documento
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {phaseDocuments.length === 0 ? (
                      <div className="rounded-md border border-dashed py-8 text-center text-gray-500">
                        Nenhum documento cadastrado nesta fase.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {phaseDocuments.map((doc: any) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between gap-3 rounded-lg border bg-white p-3 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                          >
                            <div className="min-w-0 flex-1">
                              <h4
                                className="truncate text-sm font-semibold text-gray-900"
                                title={doc.title}
                              >
                                {doc.title}
                              </h4>
                              <p className="truncate text-xs text-gray-500">
                                {getDocumentTypeLabel(doc.type)}
                                {doc.author && ` · ${doc.author}`}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {renderDocumentActions(doc, {
                                phaseKey: null,
                                allowVoting: Boolean(phase.hasVoting)
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )
          })()}
          </main>
        </div>
        </div>
        
        {/* Modal para Adicionar Documentos */}
        <Dialog
          open={isAddDocumentOpen}
          onOpenChange={(open) => {
            if (open) {
              setIsAddDocumentOpen(true)
            } else {
              resetDocumentForm()
            }
          }}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingDocumentId ? 'Editar Documento' : 'Adicionar Novo Documento'}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              {/* Sessão Legislativa */}
              <div>
                <label className="text-sm font-medium block mb-1">Sessão Legislativa *</label>
                <Select
                  value={documentForm.sessionId}
                  onValueChange={(value) => setDocumentForm({...documentForm, sessionId: value})}
                  disabled={Boolean(editingDocumentId)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a sessão" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSessions.length === 0 ? (
                      <SelectItem value="none" disabled>Nenhuma sessão disponível</SelectItem>
                    ) : (
                      availableSessions.map((session) => (
                        <SelectItem key={session.id} value={session.id}>
                          {session.sessionNumber ? `Sessão ${session.sessionNumber} - ` : ''}{session.title} ({new Date(session.scheduledAt).toLocaleDateString('pt-BR')}) {session.status === 'CLOSED' ? '[Encerrada]' : ''}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Título do Documento */}
              <div>
                <label className="text-sm font-medium block mb-1">Título do Documento *</label>
                <Input
                  value={documentForm.title}
                  onChange={(e) => setDocumentForm({...documentForm, title: e.target.value})}
                  placeholder="Ex: Projeto de Lei 001/2024 - Alteração do Código Tributário"
                  className="w-full"
                />
              </div>
              
              {/* Tipo de Documento */}
              <div>
                <label className="text-sm font-medium block mb-1">Tipo de Documento *</label>
                <Select
                  value={documentForm.type}
                  onValueChange={(value) => setDocumentForm({...documentForm, type: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {getAvailableDocumentTypes().map((type) => (
                      <SelectItem key={type.id} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {getAvailableDocumentTypes().length === 0 && (
                  <p className="mt-1 text-xs text-red-500">
                    Nenhum tipo ativo cadastrado. Cadastre em &quot;Tipos de Docs&quot;.
                  </p>
                )}
              </div>
              
              {/* Autor/Proponente */}
              <div>
                <label className="text-sm font-medium block mb-2">Autor/Proponente (opcional)</label>
                <p className="text-xs text-gray-500 mb-2">
                  Selecione um ou mais vereadores. Deixe em branco para documentos sem proponente (ex: atas).
                </p>
                <div className="max-h-48 overflow-y-auto border rounded-md p-3 bg-gray-50 space-y-2">
                  {councilorsForDocument.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-2">Carregando vereadores...</p>
                  ) : (
                    councilorsForDocument.map((councilor) => (
                      <label 
                        key={councilor.id} 
                        className="flex items-center gap-3 p-2 hover:bg-white rounded-md cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={documentForm.selectedAuthors.includes(councilor.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setDocumentForm({
                                ...documentForm,
                                selectedAuthors: [...documentForm.selectedAuthors, councilor.id]
                              })
                            } else {
                              setDocumentForm({
                                ...documentForm,
                                selectedAuthors: documentForm.selectedAuthors.filter(id => id !== councilor.id)
                              })
                            }
                          }}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="flex items-center gap-2 flex-1">
                          {councilor.photoUrl ? (
                            <img 
                              src={councilor.photoUrl} 
                              alt={getDisplayName(councilor)}
                              className="w-8 h-8 rounded-full object-cover border"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium">
                              {getDisplayName(councilor).split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{getDisplayName(councilor)}</p>
                            {councilor.party && (
                              <p className="text-xs text-gray-500">{councilor.party}</p>
                            )}
                          </div>
                          {councilor.role === 'PRESIDENT' && (
                            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">
                              Presidente
                            </span>
                          )}
                        </div>
                      </label>
                    ))
                  )}
                </div>
                {documentForm.selectedAuthors.length > 0 && (
                  <p className="text-xs text-blue-600 mt-2">
                    {documentForm.selectedAuthors.length} selecionado(s): {
                      documentForm.selectedAuthors
                        .map(id => {
                          const councilor = councilorsForDocument.find(c => c.id === id)
                          return councilor ? getDisplayName(councilor) : undefined
                        })
                        .filter(Boolean)
                        .join(', ')
                    }
                  </p>
                )}
              </div>
              
              {/* Conteúdo do Documento */}
              <div>
                <label className="text-sm font-medium block mb-1">Conteúdo do Documento (opcional)</label>
                <Textarea
                  value={documentForm.content}
                  onChange={(e) => setDocumentForm({...documentForm, content: e.target.value})}
                  placeholder="Descreva o conteúdo principal do documento ou deixe um resumo para acompanhar o PDF..."
                  className="w-full min-h-[120px]"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Você pode salvar com texto, com PDF, ou com ambos.
                </p>
              </div>

              {editingDocumentId ? (
                documentForm.attachmentUrl && (
                  <div>
                    <label className="text-sm font-medium block mb-1">Anexo em PDF</label>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-green-700">
                      <span>{documentForm.attachmentName || 'PDF anexado'}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(documentForm.attachmentUrl, '_blank', 'noopener,noreferrer')}
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Abrir
                      </Button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      O anexo não pode ser alterado durante a edição.
                    </p>
                  </div>
                )
              ) : (
                <div>
                  <label className="text-sm font-medium block mb-1">Anexo em PDF (opcional)</label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            handleDocumentPdfUpload(file)
                            e.currentTarget.value = ''
                          }
                        }}
                      />
                      <Button type="button" variant="outline" disabled={uploadingDocumentPdf} asChild>
                        <span>
                          {uploadingDocumentPdf ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4 mr-2" />
                          )}
                          Enviar PDF
                        </span>
                      </Button>
                    </label>
                    {documentForm.attachmentName ? (
                      <div className="flex flex-wrap items-center gap-2 text-sm text-green-700">
                        <span>{documentForm.attachmentName}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(documentForm.attachmentUrl, '_blank', 'noopener,noreferrer')}
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Abrir
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDocumentForm({
                            ...documentForm,
                            attachmentName: '',
                            attachmentPath: '',
                            attachmentUrl: '',
                            attachmentMimeType: ''
                          })}
                        >
                          Remover
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">
                        Anexe o arquivo oficial em PDF para consulta dos vereadores na sessão atual.
                      </p>
                    )}
                  </div>
                </div>
              )}
              
              {/* Fase (somente leitura) */}
              <div>
                <label className="text-sm font-medium block mb-1">Fase da Sessão</label>
                <Input
                  value={documentPhase.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                  disabled
                  className="w-full bg-gray-100"
                />
              </div>
            </div>
            
            {/* Botões de Ação */}
            <div className="flex gap-2 pt-4">
              <Button 
                onClick={handleSaveDocument}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {editingDocumentId ? (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Salvar Alterações
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-1" />
                    Salvar Documento
                  </>
                )}
              </Button>
              <Button 
                variant="outline"
                onClick={resetDocumentForm}
              >
                Cancelar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog
          open={isAttendanceJustificationOpen}
          onOpenChange={(open) => {
            setIsAttendanceJustificationOpen(open)
            if (!open) {
              setSelectedAttendance(null)
              setAbsenceJustification('')
            }
          }}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {selectedAttendance?.absenceJustification ? 'Editar justificativa de falta' : 'Justificar falta'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-medium text-amber-900">
                  {selectedAttendance?.user ? getDisplayName(selectedAttendance.user) : 'Vereador'}
                </p>
                <p className="text-xs text-amber-700">
                  Registre o motivo da ausência para exibição no painel durante a chamada.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Justificativa</label>
                <Textarea
                  value={absenceJustification}
                  onChange={(e) => setAbsenceJustification(e.target.value)}
                  placeholder="Ex: compromisso oficial, atestado médico, viagem institucional..."
                  className="min-h-[120px]"
                  maxLength={500}
                />
                <p className="mt-1 text-right text-xs text-gray-500">
                  {absenceJustification.length}/500
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSaveAttendanceJustification}
                  className="bg-amber-600 hover:bg-amber-700"
                >
                  Salvar justificativa
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAttendanceJustificationOpen(false)
                    setSelectedAttendance(null)
                    setAbsenceJustification('')
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Seleção de Sessão para Iniciar */}
        <Dialog open={isSelectSessionOpen} onOpenChange={setIsSelectSessionOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Iniciar Sessão</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-gray-500 mb-2">
                Selecione qual das sessões agendadas você deseja iniciar:
              </p>
              {scheduledSessions.length === 0 ? (
                <p className="text-center text-gray-500">Nenhuma sessão agendada disponível.</p>
              ) : (
                scheduledSessions.map((session) => (
                  <Button
                    key={session.id}
                    variant="outline"
                    className="w-full justify-start h-auto py-3 px-4 hover:bg-green-50 hover:border-green-200 hover:text-green-700 transition-colors"
                    onClick={() => handleSessionControl('start', session.id)}
                  >
                    <div className="text-left w-full">
                      <div className="font-medium">{session.title}</div>
                      <div className="text-sm text-gray-500 mt-1">
                        {new Date(session.scheduledAt).toLocaleDateString('pt-BR')}
                        {session.sessionNumber && ` • Sessão Nº ${session.sessionNumber}`}
                      </div>
                    </div>
                  </Button>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
