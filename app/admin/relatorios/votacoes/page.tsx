"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Download, Lock, Vote, FileText, Loader2, Inbox, Users } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

import { exportToPDF } from "@/lib/export-utils";

function VoteChips({ votes }: { votes: any[] }) {
  const list = votes || [];
  const yes = list.filter((v) => v.voteType === "YES").length;
  const no = list.filter((v) => v.voteType === "NO").length;
  const abst = list.filter((v) => v.voteType === "ABSTENTION").length;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-700">
        SIM {yes}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">
        NÃO {no}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 font-medium text-gray-600">
        ABST {abst}
      </span>
    </div>
  );
}

function voteBadgeVariant(voteType: string) {
  if (voteType === "YES") return "default" as const;
  if (voteType === "NO") return "destructive" as const;
  return "secondary" as const;
}

function voteLabel(voteType: string) {
  if (voteType === "YES") return "SIM";
  if (voteType === "NO") return "NÃO";
  return "ABST";
}

export default function VotesReportPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);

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
      const res = await fetch(`/api/reports/votes?sessionId=${selectedSessionId}`);
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch (error) {
      console.error("Erro ao buscar relatório:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSession = (value: string) => {
    setSelectedSessionId(value);
    setReportData(null);
  };

  const handleExport = () => {
    if (!reportData) return;
    const columns = ["Item", "Ementa/Descrição", "Status", "Resultado"];

    let data: any[][] = [];

    // Matérias
    if (reportData.matters) {
      data = data.concat(
        reportData.matters.map((m: any) => [
          `[MATÉRIA] ${m.matter.title}`,
          m.matter.description,
          m.matter.status,
          `${m.matter.votes.filter((v: any) => v.voteType === "YES").length} SIM / ${m.matter.votes.filter((v: any) => v.voteType === "NO").length} NÃO / ${m.matter.votes.filter((v: any) => v.voteType === "ABSTENTION").length} ABST`,
        ])
      );
    }

    // Documentos
    if (reportData.documents) {
      data = data.concat(
        reportData.documents.map((d: any) => [
          `[DOC] ${d.title}`,
          d.isSecret ? `${d.type} (secreto)` : d.type,
          d.isApproved ? "APROVADO" : d.isApproved === false ? "REJEITADO" : "NÃO VOTADO",
          d.votes
            ? `${d.votes.filter((v: any) => v.voteType === "YES").length} SIM / ${d.votes.filter((v: any) => v.voteType === "NO").length} NÃO / ${d.votes.filter((v: any) => v.voteType === "ABSTENTION").length} ABST`
            : "-",
        ])
      );
    }

    exportToPDF(
      `Relatório de Votações - ${reportData.title}`,
      columns,
      data,
      `votacoes_${selectedSessionId}`
    );
  };

  const matters = reportData?.matters ?? [];
  const documents = reportData?.documents ?? [];
  const secretDocuments = documents.filter((d: any) => d.isSecret).length;
  const totalVotes =
    matters.reduce((acc: number, m: any) => acc + (m.matter?.votes?.length || 0), 0) +
    documents.reduce((acc: number, d: any) => acc + (d.votes?.length || 0), 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Vote className="h-5 w-5 text-purple-600" />
            Relatório de Votações por Sessão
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

            {reportData && (
              <Button variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Exportar PDF
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {loading && !reportData && (
        <div className="space-y-2">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      )}

      {!reportData && !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="rounded-full bg-purple-50 p-3">
              <Inbox className="h-6 w-6 text-purple-500" />
            </div>
            <div>
              <p className="font-medium text-gray-700">Nenhum relatório gerado</p>
              <p className="text-sm text-gray-500">
                Selecione uma sessão e clique em <strong>Gerar Relatório</strong> para ver as votações.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {reportData && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-blue-100 p-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Matérias votadas</p>
                  <p className="text-xl font-bold text-gray-900">{matters.length}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-indigo-100 p-2">
                  <Vote className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Documentos</p>
                  <p className="text-xl font-bold text-gray-900">{documents.length}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-amber-100 p-2">
                  <Lock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Votações secretas</p>
                  <p className="text-xl font-bold text-gray-900">{secretDocuments}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="rounded-lg bg-emerald-100 p-2">
                  <Users className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total de votos</p>
                  <p className="text-xl font-bold text-gray-900">{totalVotes}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{reportData.title} — Detalhes das Votações</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="matters">
                <TabsList>
                  <TabsTrigger value="matters">Matérias ({matters.length})</TabsTrigger>
                  <TabsTrigger value="documents">Documentos ({documents.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="matters" className="space-y-4">
                  {matters.length === 0 && (
                    <div className="rounded-lg border border-dashed py-10 text-center text-sm text-gray-500">
                      Nenhuma matéria votada nesta sessão.
                    </div>
                  )}
                  {matters.map((item: any) => (
                    <div key={item.id} className="space-y-4 rounded-lg border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-lg text-gray-900">{item.matter.title}</h3>
                          <p className="text-sm text-muted-foreground">{item.matter.description}</p>
                        </div>
                        <Badge className="shrink-0">{item.matter.status}</Badge>
                      </div>

                      <div className="rounded-md bg-muted/50 p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold">Votos ({item.matter.votes.length})</h4>
                          <VoteChips votes={item.matter.votes} />
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
                          {item.matter.votes.map((vote: any) => (
                            <div key={vote.id} className="flex items-center gap-2">
                              <Badge variant={voteBadgeVariant(vote.voteType)}>
                                {voteLabel(vote.voteType)}
                              </Badge>
                              <span className="truncate">{vote.user.fullName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="documents" className="space-y-4">
                  {documents.length === 0 && (
                    <div className="rounded-lg border border-dashed py-10 text-center text-sm text-gray-500">
                      Nenhum documento nesta sessão.
                    </div>
                  )}
                  {documents.map((doc: any) => (
                    <div key={doc.id} className="space-y-4 rounded-lg border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="flex items-center gap-2 font-bold text-lg text-gray-900">
                            {doc.title}
                            {doc.isSecret && (
                              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
                                <Lock className="mr-1 h-3 w-3" />
                                Secreto
                              </Badge>
                            )}
                          </h3>
                          <p className="text-sm text-muted-foreground">{doc.type}</p>
                        </div>
                        <Badge
                          className={cn(
                            "shrink-0",
                            doc.isApproved
                              ? "bg-green-600"
                              : doc.isApproved === false
                                ? "bg-red-600"
                                : "bg-gray-400"
                          )}
                        >
                          {doc.isApproved ? "APROVADO" : doc.isApproved === false ? "REJEITADO" : "NÃO VOTADO"}
                        </Badge>
                      </div>

                      {doc.votes.length > 0 && (
                        <div className="rounded-md bg-muted/50 p-4">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold">Votos ({doc.votes.length})</h4>
                            <VoteChips votes={doc.votes} />
                          </div>
                          {doc.isSecret ? (
                            <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                              <Lock className="h-4 w-4 shrink-0" />
                              Votação secreta — a escolha de cada vereador não é divulgada, apenas a contagem total.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
                              {doc.votes.map((vote: any) => (
                                <div key={vote.id} className="flex items-center gap-2">
                                  <Badge variant={voteBadgeVariant(vote.voteType)}>
                                    {voteLabel(vote.voteType)}
                                  </Badge>
                                  <span className="truncate">{vote.user.fullName}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
