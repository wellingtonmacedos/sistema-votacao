"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Vote, UserCheck, ArrowLeft, ArrowRight, Download, Filter } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const REPORTS = [
  {
    href: "/admin/relatorios/sessoes",
    title: "Relatório de Sessões",
    subtitle: "Histórico por período",
    description:
      "Visualize sessões por mês, verifique quórum, pautas discutidas, documentos apresentados e o tempo de cada fase.",
    icon: Calendar,
    cardClass: "border-l-blue-500",
    iconClass: "bg-blue-100 group-hover:bg-blue-200",
    iconColor: "text-blue-600",
    arrowClass: "group-hover:text-blue-500",
    textClass: "text-blue-600",
    dotClass: "bg-blue-500",
    features: ["Filtro por mês e ano", "Histórico de fases", "Exportação em PDF"],
  },
  {
    href: "/admin/relatorios/votacoes",
    title: "Relatório de Votações",
    subtitle: "Votos por matéria e documento",
    description:
      "Analise como cada vereador votou em cada matéria e documento, com destaque para as votações secretas.",
    icon: Vote,
    cardClass: "border-l-purple-500",
    iconClass: "bg-purple-100 group-hover:bg-purple-200",
    iconColor: "text-purple-600",
    arrowClass: "group-hover:text-purple-500",
    textClass: "text-purple-600",
    dotClass: "bg-purple-500",
    features: ["Matérias e documentos", "Resumo SIM / NÃO / Abstenção", "Exportação em PDF"],
  },
  {
    href: "/admin/relatorios/presenca",
    title: "Relatório de Presença",
    subtitle: "Assiduidade dos parlamentares",
    description:
      "Monitore a presença dos vereadores em cada sessão, horários de chegada e total de presentes e ausentes.",
    icon: UserCheck,
    cardClass: "border-l-green-500",
    iconClass: "bg-green-100 group-hover:bg-green-200",
    iconColor: "text-green-600",
    arrowClass: "group-hover:text-green-500",
    textClass: "text-green-600",
    dotClass: "bg-green-500",
    features: ["Busca e ordenação", "Taxa de presença", "Exportação em PDF"],
  },
];

export default function ReportsDashboard() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col space-y-2">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900">
          <Download className="h-6 w-6 text-blue-600" />
          Painel de Relatórios
        </h2>
        <p className="max-w-2xl text-sm text-gray-500">
          Acesse e exporte relatórios detalhados sobre as sessões, votações e a presença dos parlamentares.
          Selecione um dos relatórios abaixo para começar.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {REPORTS.map((report) => {
          const Icon = report.icon;
          return (
            <Link key={report.href} href={report.href} className="group">
              <Card
                className={`flex h-full flex-col border-l-4 ${report.cardClass} transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg`}
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-2.5 transition-colors ${report.iconClass}`}>
                      <Icon className={`h-6 w-6 ${report.iconColor}`} />
                    </div>
                    <ArrowRight className={`h-5 w-5 text-gray-300 transition-colors ${report.arrowClass}`} />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{report.title}</CardTitle>
                    <p className={`mt-1 text-xs font-medium ${report.textClass}`}>{report.subtitle}</p>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm text-gray-600">{report.description}</p>
                  <ul className="mt-3 space-y-1">
                    {report.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-xs text-gray-500">
                        <span className={`h-1.5 w-1.5 rounded-full ${report.dotClass}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="border-t pt-4">
                  <span className={`text-sm font-medium ${report.textClass} group-hover:underline`}>
                    Acessar relatório &rarr;
                  </span>
                </CardFooter>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-sm text-blue-800">
        <Filter className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Todos os relatórios podem ser exportados em PDF para arquivo e impressão, respeitando os filtros
          aplicados em cada tela. Votações secretas exibem apenas a contagem total dos votos.
        </p>
      </div>

      <div className="flex justify-end">
        <Link href="/admin">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Menu Principal
          </Button>
        </Link>
      </div>
    </div>
  );
}
