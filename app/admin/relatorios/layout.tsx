"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileText, Vote, UserCheck, BarChart, LayoutDashboard } from "lucide-react";

const REPORT_TABS = [
  { href: "/admin/relatorios", label: "Visão Geral", icon: BarChart, exact: true },
  { href: "/admin/relatorios/sessoes", label: "Sessões", icon: FileText },
  { href: "/admin/relatorios/votacoes", label: "Votações", icon: Vote },
  { href: "/admin/relatorios/presenca", label: "Presença", icon: UserCheck },
];

export default function ReportsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="container mx-auto py-6 px-6 space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 text-white shadow-sm">
            <BarChart className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Relatórios</h1>
            <p className="text-sm text-gray-500">Análises e exportações das atividades legislativas</p>
          </div>
        </div>
        <Link href="/admin">
          <Button variant="outline" size="sm" className="gap-2">
            <LayoutDashboard className="h-4 w-4" />
            Voltar ao Dashboard
          </Button>
        </Link>
      </div>

      <nav className="flex w-fit flex-wrap gap-1 rounded-lg border bg-gray-50 p-1">
        {REPORT_TABS.map((tab) => {
          const isActive = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link key={tab.href} href={tab.href}>
              <span
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-gray-600 hover:bg-white/70 hover:text-gray-900"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="min-h-[600px] rounded-lg border bg-white p-6 shadow-sm">
        {children}
      </div>
    </div>
  );
}
