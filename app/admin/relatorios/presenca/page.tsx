"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, CheckCircle, XCircle, Loader2, Inbox, Users, UserCheck, UserX } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import { exportToPDF } from "@/lib/export-utils";

export default function PresenceReportPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "present" | "absent">("all");
  const [sortBy, setSortBy] = useState<"name" | "arrival">("name");

  useEffect(() => {
    fetch("/api/admin/sessions")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setSessions(data);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setSessionsLoading(false));
  }, []);

  const fetchReport = async () => {
    if (!selectedSessionId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/presence?sessionId=${selectedSessionId}`);
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
        setHasGenerated(true);
      }
    } catch (error) {
      console.error("Erro ao buscar relatório:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSession = (value: string) => {
    setSelectedSessionId(value);
    setReportData([]);
    setHasGenerated(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const handleExport = () => {
    if (!reportData.length) return;
    const columns = ["Vereador", "Partido", "Status", "Horário de Chegada"];
    const data = visibleRows.map((c) => [
      c.fullName,
      c.party || "-",
      c.isPresent ? "PRESENTE" : "AUSENTE",
      c.arrivedAt ? format(new Date(c.arrivedAt), "HH:mm:ss", { locale: ptBR }) : "-",
    ]);
    const sessionTitle = sessions.find((s) => s.id === selectedSessionId)?.title || "Sessão";
    exportToPDF(
      `Lista de Presença - ${sessionTitle}`,
      columns,
      data,
      `presenca_${selectedSessionId}`
    );
  };

  const presentCount = reportData.filter((c) => c.isPresent).length;
  const totalCount = reportData.length;
  const absentCount = totalCount - presentCount;
  const presenceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = reportData.filter((c) => {
      const matchesTerm =
        term.length === 0 ||
        c.fullName.toLowerCase().includes(term) ||
        (c.party || "").toLowerCase().includes(term);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "present" ? c.isPresent : !c.isPresent);
      return matchesTerm && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "arrival") {
        const aTime = a.arrivedAt ? new Date(a.arrivedAt).getTime() : Number.POSITIVE_INFINITY;
        const bTime = b.arrivedAt ? new Date(b.arrivedAt).getTime() : Number.POSITIVE_INFINITY;
        if (aTime !== bTime) return aTime - bTime;
      }
      return a.fullName.localeCompare(b.fullName, "pt-BR");
    });
  }, [reportData, search, statusFilter, sortBy]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserCheck className="h-5 w-5 text-green-600" />
            Relatório de Presença por Sessão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-full space-y-2 sm:w-[400px]">
              <label className="text-sm font-medium">Selecione a Sessão</label>
              <Select
                value={selectedSessionId}
                onValueChange={handleSelectSession}
                disabled={sessionsLoading || sessions.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      sessionsLoading
                        ? "Carregando sessões..."
                        : sessions.length === 0
                          ? "Nenhuma sessão disponível"
                          : "Escolha uma sessão..."
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {sessions.map((session) => (
                    <SelectItem key={session.id} value={session.id}>
                      {format(new Date(session.date), "dd/MM/yyyy", { locale: ptBR })} - {session.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={fetchReport} disabled={loading || !selectedSessionId}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {loading ? "Buscando..." : "Gerar Relatório"}
            </Button>

            {reportData.length > 0 && (
              <Button variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Exportar PDF
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {!hasGenerated && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="rounded-full bg-green-50 p-3">
              <Inbox className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="font-medium text-gray-700">Nenhum relatório gerado</p>
              <p className="text-sm text-gray-500">
                Selecione uma sessão e clique em <strong>Gerar Relatório</strong> para ver a presença.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {hasGenerated && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-gray-100 p-2">
                  <Users className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total de vereadores</p>
                  <p className="text-xl font-bold text-gray-900">{totalCount}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-green-100 p-2">
                  <UserCheck className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Presentes</p>
                  <p className="text-xl font-bold text-green-700">{presentCount}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-red-100 p-2">
                  <UserX className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Ausentes</p>
                  <p className="text-xl font-bold text-red-700">{absentCount}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-lg">Lista de Presença</CardTitle>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-sm",
                    presenceRate >= 50
                      ? "border-green-200 bg-green-50 text-green-700"
                      : "border-red-200 bg-red-50 text-red-700"
                  )}
                >
                  Taxa de presença: {presenceRate}%
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={presenceRate} className="h-2" />
                <span className="shrink-0 text-xs text-gray-500">
                  {presentCount}/{totalCount}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nome ou partido..."
                    className="pl-9"
                  />
                </div>
                <div className="inline-flex rounded-lg border bg-white p-1">
                  {([
                    { id: "all", label: "Todos" },
                    { id: "present", label: "Presentes" },
                    { id: "absent", label: "Ausentes" },
                  ] as const).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setStatusFilter(option.id)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        statusFilter === option.id
                          ? "bg-green-600 text-white"
                          : "text-gray-600 hover:bg-gray-100"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-xs text-gray-500">Ordenar por</span>
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as "name" | "arrival")}>
                    <SelectTrigger className="h-9 w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Nome</SelectItem>
                      <SelectItem value="arrival">Horário de chegada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {visibleRows.length === 0 ? (
                <div className="rounded-lg border border-dashed py-10 text-center text-sm text-gray-500">
                  Nenhum vereador encontrado para os filtros aplicados.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Foto</TableHead>
                      <TableHead>Vereador</TableHead>
                      <TableHead>Partido</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Horário de Chegada</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleRows.map((councilor) => (
                      <TableRow key={councilor.id}>
                        <TableCell>
                          <Avatar>
                            <AvatarImage src={councilor.photoUrl || ""} />
                            <AvatarFallback>{getInitials(councilor.fullName)}</AvatarFallback>
                          </Avatar>
                        </TableCell>
                        <TableCell className="font-medium">{councilor.fullName}</TableCell>
                        <TableCell>
                          {councilor.party ? (
                            <Badge variant="outline">{councilor.party}</Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {councilor.isPresent ? (
                            <div className="flex items-center font-medium text-green-600">
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Presente
                            </div>
                          ) : (
                            <div className="flex items-center font-medium text-red-600">
                              <XCircle className="mr-2 h-4 w-4" />
                              Ausente
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {councilor.arrivedAt
                            ? format(new Date(councilor.arrivedAt), "HH:mm:ss", { locale: ptBR })
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
