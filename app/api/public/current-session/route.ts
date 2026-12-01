import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    // Buscar sessão ativa
    const currentSession = await prisma.votingSession.findFirst({
      where: {
        status: {
          not: 'CLOSED'
        }
      },
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' }
      ],
      include: {
        documents: {
          where: {
            isBeingRead: true
          }
        }
      }
    })

    if (!currentSession) {
      return NextResponse.json(null)
    }

    // Preparar dados do documento atual
    let currentDocument = null
    if (currentSession.documents.length > 0) {
      const doc = currentSession.documents[0]
      currentDocument = {
        id: doc.id,
        title: doc.title,
        type: doc.type,
        content: doc.content,
        author: doc.author
      }
    }

    const resolveDocumentProponent = async (author: string | null | undefined, creator: { fullName: string; nickname: string | null; photoUrl: string | null; role: string }) => {
      const normalizedAuthor = author?.trim()

      // Sem autor informado: usa o criador apenas se for vereador/presidente.
      // O administrador não deve aparecer como proponente.
      const creatorProponent = creator.role !== 'ADMIN'
        ? { fullName: creator.fullName, nickname: creator.nickname, photoUrl: creator.photoUrl }
        : null

      if (!normalizedAuthor) {
        return creatorProponent
      }

      const authorNames = normalizedAuthor
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean)

      if (authorNames.length === 0) {
        return creatorProponent
      }

      const matchedAuthors = await prisma.user.findMany({
        where: {
          fullName: { in: authorNames }
        },
        select: {
          fullName: true,
          nickname: true,
          photoUrl: true
        }
      })

      const firstMatchedAuthor = authorNames
        .map((name) => matchedAuthors.find((user) => user.fullName === name))
        .find(Boolean)

      return {
        fullName: normalizedAuthor,
        nickname: authorNames.length === 1 ? firstMatchedAuthor?.nickname?.trim() || null : null,
        photoUrl: firstMatchedAuthor?.photoUrl || null
      }
    }

    // Preparar dados da votação atual
    let currentVoting = null
    
    // Buscar matéria em votação separadamente
    const votingMatter = await prisma.matter.findFirst({
      where: {
        status: 'VOTING',
        sessions: {
          some: {
            sessionId: currentSession.id
          }
        }
      },
      include: {
        creator: {
          select: {
            fullName: true,
            nickname: true,
            photoUrl: true,
            role: true
          }
        },
        votes: {
          include: {
            user: true
          }
        }
      }
    })
    
    if (votingMatter) {
      const yesVotes = votingMatter.votes.filter((v) => v.voteType === 'YES').length
      const noVotes = votingMatter.votes.filter((v) => v.voteType === 'NO').length
      const abstentionVotes = votingMatter.votes.filter((v) => v.voteType === 'ABSTENTION').length
      
      // Contar total de vereadores presentes
      const totalVoters = await prisma.attendance.count({
        where: {
          sessionId: currentSession.id,
          isPresent: true
        }
      })

      currentVoting = {
        type: 'matter',
        id: votingMatter.id,
        title: votingMatter.title,
        description: votingMatter.description,
        proponent: votingMatter.creator.role !== 'ADMIN'
          ? {
              fullName: votingMatter.creator.fullName,
              nickname: votingMatter.creator.nickname,
              photoUrl: votingMatter.creator.photoUrl
            }
          : null,
        votes: {
          yes: yesVotes,
          no: noVotes,
          abstention: abstentionVotes
        },
        totalVoters,
        isActive: votingMatter.status === 'VOTING'
      }
    } else {
      // Buscar documento em votação
      const votingDocument = await prisma.document.findFirst({
        where: {
          sessionId: currentSession.id,
          isVoting: true
        },
        include: {
          creator: {
            select: {
              fullName: true,
              nickname: true,
              photoUrl: true,
              role: true
            }
          },
          votes: {
            include: {
              user: true
            }
          }
        },
        orderBy: { updatedAt: 'desc' }
      })

      if (votingDocument) {
        const documentProponent = await resolveDocumentProponent(votingDocument.author, votingDocument.creator)
        const yesVotes = votingDocument.votes.filter((v) => v.voteType === 'YES').length
        const noVotes = votingDocument.votes.filter((v) => v.voteType === 'NO').length
        const abstentionVotes = votingDocument.votes.filter((v) => v.voteType === 'ABSTENTION').length
        
        // Contar total de vereadores presentes
        const totalVoters = await prisma.attendance.count({
          where: {
            sessionId: currentSession.id,
            isPresent: true
          }
        })

        currentVoting = {
          type: 'document',
          id: votingDocument.id,
          title: votingDocument.title,
          description: votingDocument.description || '',
          documentType: votingDocument.type,
          author: votingDocument.author || '',
          proponent: documentProponent,
          votes: {
            yes: yesVotes,
            no: noVotes,
            abstention: abstentionVotes
          },
          totalVoters,
          isSecret: votingDocument.isSecret,
          isActive: true
        }
      }
    }

    // Timer real baseado nos campos do banco de dados
    let timer = null
    if (currentSession.timerStartedAt && currentSession.timerDuration && currentSession.timerPhase) {
      const now = new Date()
      const startTime = new Date(currentSession.timerStartedAt)
      const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000)
      const timeRemaining = Math.max(0, currentSession.timerDuration - elapsed)
      
      if (timeRemaining > 0) {
        timer = {
          isActive: true,
          timeRemaining,
          phase: currentSession.timerPhase
        }
      }
    }

    const responseData = {
      id: currentSession.id,
      title: currentSession.title,
      sessionNumber: currentSession.sessionNumber,
      date: currentSession.date,
      status: currentSession.status,
      currentPhase: currentSession.currentPhase,
      isAttendanceOpen: currentSession.isAttendanceOpen,
      isSpeechRequestsOpen: currentSession.isSpeechRequestsOpen,
      currentDocument,
      currentVoting,
      timer
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Erro ao buscar sessão atual:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
