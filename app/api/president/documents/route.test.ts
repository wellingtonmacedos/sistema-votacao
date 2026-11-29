import { beforeEach, describe, expect, it, vi } from "vitest"

const { getServerSessionMock, prismaMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  prismaMock: {
    votingSession: { findFirst: vi.fn() },
    document: { findMany: vi.fn() },
  },
}))

vi.mock("next-auth", () => ({ getServerSession: getServerSessionMock }))
vi.mock("@/lib/auth", () => ({ authOptions: {} }))
vi.mock("@/lib/db", () => ({ prisma: prismaMock }))

import { GET } from "@/app/api/president/documents/route"

beforeEach(() => {
  vi.clearAllMocks()
  getServerSessionMock.mockResolvedValue({ user: { id: "p1", role: "PRESIDENT" } })
  prismaMock.votingSession.findFirst.mockResolvedValue({
    id: "s1",
    title: "Sessão Ordinária",
    sessionNumber: "01/2026",
    date: new Date("2026-01-20T19:00:00.000Z"),
  })
  prismaMock.document.findMany.mockResolvedValue([])
})

describe("GET /api/president/documents", () => {
  it("exige autenticação", async () => {
    getServerSessionMock.mockResolvedValue(null)

    const response = await GET()

    expect(response.status).toBe(401)
    expect(prismaMock.votingSession.findFirst).not.toHaveBeenCalled()
  })

  it("permite apenas o perfil presidente", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "c1", role: "COUNCILOR" } })

    const response = await GET()

    expect(response.status).toBe(403)
    expect(prismaMock.votingSession.findFirst).not.toHaveBeenCalled()
  })

  it("retorna lista vazia quando não há sessão ativa", async () => {
    prismaMock.votingSession.findFirst.mockResolvedValue(null)

    const response = await GET()

    expect(await response.json()).toEqual({ session: null, documents: [] })
    expect(prismaMock.document.findMany).not.toHaveBeenCalled()
  })

  it("retorna documentos da sessão sem atribuir documentos do admin a ele como autor", async () => {
    prismaMock.document.findMany.mockResolvedValue([
      {
        id: "d1",
        title: "Ata",
        type: "ATA",
        phase: "PEQUENO_EXPEDIENTE",
        author: null,
        content: null,
        attachmentName: null,
        attachmentUrl: null,
        attachmentMimeType: null,
        createdAt: new Date("2026-01-20T18:00:00.000Z"),
        creator: { fullName: "Administrador", role: "ADMIN" },
      },
    ])

    const response = await GET()
    const json = await response.json()

    expect(json.session).toMatchObject({ id: "s1", title: "Sessão Ordinária" })
    expect(json.documents).toMatchObject([{ id: "d1", title: "Ata", author: null, content: "" }])
  })
})
