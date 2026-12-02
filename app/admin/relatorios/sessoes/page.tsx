"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, Clock, History as HistoryIcon, Loader2, Inbox, Calendar, FileText, Users } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { exportToPDF } from "@/lib/export-utils";

type PhaseRow = {
  id: string;
  phase: string;
  label: string;
  color: string;
  startedAt: string;
  endedAt: string | null;
  isOpen: boolean;
  durationMs: number;
  durationHuman: string;
};

type PhaseHistory = {
  session: any;
  phases: PhaseRow[];
  summary: {
    totalPhases: number;
    totalDurationMs: number;
    totalDurationHuman: string;
  };
};

const MONTHS = [
  { value: "1", label: "Janeiro" },
  { value: "2", label: "Fevereiro" },
  { value: "3", label: "Março" },
  { value: "4", label: "Abril" },
  { value: "5", label: "Maio" },
  { value: "6", label: "Junho" },
  { value: "7", label: "Julho" },
  { value: "8", label: "Agosto" },
  { value: "9", label: "Setembro" },
  { value: "10", label: "Outubro" },
  { value: "11", label: "Novembro" },
  { value: "12", label: "Dezembro" },
];

const YEARS = ["2024", "2025", "2026"];

function statusBadgeVariant(status: string) {
  if (status === "CLOSED") return "secondary" as const;
  return "default" as const;
}

export default function SessionsReportPage() {
  const [month, setMonth] = useState<string>(String(new Date().getMonth() + 1));
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [historyBySession, setHistoryBySession] = useState<Record<string, PhaseHistory>>({});
  const [loadingHistory, setLoadingHistory] = useState<Record<string, boolean>>({});

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/sessions?month=${month}&year=${year}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        setHistoryBySession({});
        setHasSearched(true);
      }
    } catch (error) {
      console.error("Erro ao buscar sessões:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadPhaseHistory = async (sessionId: string) => {
    if (historyBySession[sessionId]) return;
    setLoadingHistory((prev) => ({ ...prev, [sessionId]: true }));
    try {
      const res = await fetch(`/api/sessions/${sessionId}/phases`);
      if (res.ok) {
        const data = (await res.json()) as PhaseHistory;
        setHistoryBySession((prev) => ({ ...prev, [sessionId]: data }));
      }
    } catch (error) {
      console.error("Erro ao buscar fases da sessão:", error);
    } finally {
      setLoadingHistory((prev) => ({ ...prev, [sessionId]: false }));
    }
  };

  const handleExport = () => {
    const columns = ["Data", "Sessão", "Status", "Matérias", "Presenças", "Duração Total"];
    const data = sessions.map((s) => {
      const hist = historyBySession[s.id];
      const duration = hist?.summary?.totalDurationHuman || "-";
      return [
        format(new Date(s.date), "dd/MM/yyyy", { locale: ptBR }),
        `${s.title} (${s.sessionNumber || "-"})`,
        s.status,
        s._count?.matters || 0,
        s._count?.attendances || 0,
        duration,
      ];
    });

    exportToPDF(
      `Relatório de Sessões - ${MONTHS.find((m) => m.value === month)?.label}/${year}`,
      columns,
      data,
      `sessoes_${month}_${year}`
    );
  };

  const formatDateTime = (iso: string | undefined | null) => {
    if (!iso) return "-";
    try {
      return format(new Date(iso), "dd/MM/yyyy HH:mm:ss", { locale: ptBR });
    } catch {
      return iso;
    }
  };

  const totalMatters = sessions.reduce((acc, s) => acc + (s._count?.matters || 0), 0);
  const totalAttendances = sessions.reduce((acc, s) => acc + (s._count?.attendances || 0), 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-blue-600" />
            Relatório de Sessões por Mês
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-[180px] space-y-2">
              <label className="text-sm font-medium">Mês</label>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o mês" />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-[180px] space-y-2">
              <label className="text-sm font-medium">Ano</label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o ano" />
                </SelectTrigger>
                <SelectContent>
                  {YEARS.map((y) => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={fetchSessions} disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {loading ? "Buscando..." : "Gerar Relatório"}
            </Button>

            {sessions.length > 0 && (
              <Button variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Exportar PDF
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {loading && (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      )}

      {hasSearched && !loading && sessions.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="rounded-full bg-blue-50 p-3">
              <Inbox className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="font-medium text-gray-700">Nenhuma sessão encontrada</p>
              <p className="text-sm text-gray-500">
                Não há sessões registradas para {MONTHS.find((m) => m.value === month)?.label}/{year}.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {sessions.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-blue-100 p-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Sessões realizadas</p>
                  <p className="text-xl font-bold text-gray-900">{sessions.length}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-indigo-100 p-2">
                  <FileText className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total de matérias</p>
                  <p className="text-xl font-bold text-gray-900">{totalMatters}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-emerald-100 p-2">
                  <Users className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total de presenças</p>
                  <p className="text-xl font-bold text-gray-900">{totalAttendances}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Histórico de Sessões</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="multiple" className="w-full">
                {sessions.map((session) => (
                  <AccordionItem key={session.id} value={session.id}>
                    <AccordionTrigger
                      className="flex-1 hover:no-underline"
                      onClick={() => loadPhaseHistory(session.id)}
                    >
                      <div className="flex flex-1 items-center gap-3 text-left">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium sm:text-base">
                          {format(new Date(session.date), "dd/MM/yyyy", { locale: ptBR })}
                        </span>
                        <span className="hidden sm:inline">
                          <span className="font-semibold">{session.title}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{session.sessionNumber}</span>
                        </span>
                        <Badge variant={statusBadgeVariant(session.status)}>{session.status}</Badge>
                        <span className="ml-auto hidden text-xs text-muted-foreground md:inline">
                          Matérias: {session._count?.matters || 0} · Presenças: {session._count?.attendances || 0}
                          {historyBySession[session.id] && (
                            <>
                              {" "}· Duração total: <strong>{historyBySession[session.id].summary.totalDurationHuman}</strong>
                            </>
                          )}
                        </span>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent>
                      <div className="pb-2 pt-3">
                        <div className="mb-3 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <HistoryIcon className="h-4 w-4" />
                            Histórico de Fases
                          </div>
                          {loadingHistory[session.id] && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Carregando...
                            </span>
                          )}
                          {historyBySession[session.id] && (
                            <div className="text-xs text-muted-foreground">
                              {historyBySession[session.id].summary.totalPhases} fase(s) · Total:{" "}
                              <strong>{historyBySession[session.id].summary.totalDurationHuman}</strong>
                            </div>
                          )}
                        </div>

                        {!historyBySession[session.id] && !loadingHistory[session.id] && (
                          <div className="text-sm text-muted-foreground">Expanda para carregar o histórico.</div>
                        )}

                        {historyBySession[session.id]?.phases?.length === 0 && (
                          <div className="text-sm text-muted-foreground">
                            Nenhum registro de fases para esta sessão.
                          </div>
                        )}

                        {historyBySession[session.id] && historyBySession[session.id].phases.length > 0 && (
                          <div className="rounded-md border">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-8">#</TableHead>
                                  <TableHead>Fase</TableHead>
                                  <TableHead className="text-right">Início</TableHead>
                                  <TableHead className="text-right">Fim</TableHead>
                                  <TableHead className="text-right">Duração</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {historyBySession[session.id].phases.map((p, idx) => (
                                  <TableRow key={p.id}>
                                    <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <span className={`inline-block h-2.5 w-2.5 rounded-full ${p.color}`} />
                                        <span className="text-sm font-medium">{p.label}</span>
                                        {p.isOpen && (
                                          <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                                            Em andamento
                                          </Badge>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right text-xs tabular-nums">
                                      {formatDateTime(p.startedAt)}
                                    </TableCell>
                                    <TableCell className="text-right text-xs tabular-nums">
                                      {formatDateTime(p.endedAt)}
                                    </TableCell>
                                    <TableCell className="text-right text-xs font-medium tabular-nums">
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
                        <Separator className="my-4" />
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
