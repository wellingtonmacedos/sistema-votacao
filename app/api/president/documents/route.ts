import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/db"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const userSession = await getServerSession(authOptions)

    if (!userSession?.user) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    if (userSession.user.role !== "PRESIDENT") {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
    }

    const currentSession = await prisma.votingSession.findFirst({
      where: { status: { not: "CLOSED" } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        sessionNumber: true,
        date: true,
      },
    })

    if (!currentSession) {
      return NextResponse.json(
        { session: null, documents: [] },
        { headers: { "Cache-Control": "no-store" } }
      )
    }

    const documents = await prisma.document.findMany({
      where: { sessionId: currentSession.id },
      orderBy: [{ phase: "asc" }, { orderIndex: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        type: true,
        phase: true,
        author: true,
        content: true,
        attachmentName: true,
        attachmentUrl: true,
        attachmentMimeType: true,
        createdAt: true,
        creator: {
          select: {
            fullName: true,
            role: true,
          },
        },
      },
    })

    return NextResponse.json(
      {
        session: currentSession,
        documents: documents.map((document) => ({
          id: document.id,
          title: document.title,
          type: document.type,
          phase: document.phase,
          author:
            document.author ||
            (document.creator.role !== "ADMIN" ? document.creator.fullName : null),
          content: document.content || "",
          attachmentName: document.attachmentName,
          attachmentUrl: document.attachmentUrl,
          attachmentMimeType: document.attachmentMimeType,
          createdAt: document.createdAt,
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    )
  } catch (error) {
    console.error("Erro ao buscar documentos da sessão do presidente:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
