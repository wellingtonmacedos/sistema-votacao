import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { PresidentDocumentsView } from "@/components/president-documents-view"
import { authOptions } from "@/lib/auth"

export default async function PresidentDocumentsPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user || session.user.role !== "PRESIDENT") {
    redirect("/login")
  }

  return <PresidentDocumentsView />
}
