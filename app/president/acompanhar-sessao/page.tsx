import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { PresidentSessionMonitor } from "@/components/president-session-monitor"
import { authOptions } from "@/lib/auth"

export default async function PresidentSessionMonitorPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user || session.user.role !== "PRESIDENT") {
    redirect("/login")
  }

  return <PresidentSessionMonitor />
}
