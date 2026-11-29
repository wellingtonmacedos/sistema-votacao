import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prismaMock, getServerSessionMock } = vi.hoisted(() => ({
  prismaMock: {
    votingSession: { findFirst: vi.fn() },
    attendance: { findUnique: vi.fn(), upsert: vi.fn() },
  },
  getServerSessionMock: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("next-auth", () => ({ getServerSession: getServerSessionMock }));

import { POST } from "@/app/api/councilor/presence/route";

function postReq(): NextRequest {
  return new NextRequest("http://localhost/api/councilor/presence", {
    method: "POST",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  getServerSessionMock.mockResolvedValue({ user: { id: "c1", role: "COUNCILOR" } });
  prismaMock.votingSession.findFirst.mockResolvedValue({
    id: "s1",
    isAttendanceOpen: false,
    status: "IN_SESSION",
  });
  prismaMock.attendance.findUnique.mockResolvedValue(null);
  prismaMock.attendance.upsert.mockResolvedValue({ arrivedAt: new Date("2026-11-29T10:00:00Z") });
});

describe("POST /api/councilor/presence", () => {
  it("exige autenticação", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const response = await POST(postReq());

    expect(response.status).toBe(401);
  });

  it("permite assinatura tardia depois do fechamento da chamada", async () => {
    const response = await POST(postReq());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(prismaMock.attendance.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sessionId_userId: { sessionId: "s1", userId: "c1" } },
        create: expect.objectContaining({ sessionId: "s1", userId: "c1", isPresent: true }),
        update: expect.objectContaining({ isPresent: true }),
      })
    );
  });

  it("não permite assinatura em sessão encerrada", async () => {
    prismaMock.votingSession.findFirst.mockResolvedValue(null);

    const response = await POST(postReq());

    expect(response.status).toBe(404);
    expect(prismaMock.attendance.upsert).not.toHaveBeenCalled();
  });

  it("não duplica uma presença já registrada", async () => {
    prismaMock.attendance.findUnique.mockResolvedValue({ isPresent: true });

    const response = await POST(postReq());

    expect(response.status).toBe(400);
    expect(prismaMock.attendance.upsert).not.toHaveBeenCalled();
  });
});
