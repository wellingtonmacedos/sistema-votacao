import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação e permissão
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      )
    }

    // Apenas ADMIN e PRESIDENT podem mover documentos
    if (session.user.role !== 'ADMIN' && session.user.role !== 'PRESIDENT') {
      return NextResponse.json(
        { error: 'Sem permissão' },
        { status: 403 }
      )
    }

    const { documentId } = await request.json()

    if (!documentId) {
      return NextResponse.json(
        { error: 'ID do documento é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar se o documento existe
    const document = await prisma.document.findUnique({
      where: { id: documentId }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Documento não encontrado' },
        { status: 404 }
      )
    }

    // Enviar documento para o Grande Expediente
    const updatedDocument = await prisma.document.update({
      where: { id: documentId },
      data: {
        isGrandeExpediente: true
      },
      include: {
        creator: {
          select: {
            fullName: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      document: updatedDocument,
      message: 'Documento enviado para o Grande Expediente com sucesso'
    })
  } catch (error) {
    console.error('Erro ao enviar documento para o Grande Expediente:', error)
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    )
  }
}
