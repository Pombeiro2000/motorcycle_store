import type { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/httpError.js'
import { prisma } from '../lib/prisma.js'
import type { ClassificationKey } from '../schemas/classification.js'
import { defaultKey, drawTargets, followPath, type Step } from './dichotomousKey.js'
import { byFamily, tally } from './statistics.js'

const include = { observations: { orderBy: { position: 'asc' } } } satisfies Prisma.ClassificationSessionInclude

type SessionRow = Prisma.ClassificationSessionGetPayload<{ include: typeof include }>
type ObservationRow = SessionRow['observations'][number]

/** A chave é guardada com a sessão: o histórico não muda se as regras mudarem. */
const keyOf = (session: SessionRow) => session.key as unknown as ClassificationKey

function objectInfo(key: ClassificationKey, id: string) {
  const object = key.objects.find((o) => o.id === id)
  return { id, name: object?.name ?? id, family: object?.family ?? '' }
}

/** Enquanto não for respondida, a observação não revela qual é o objeto. */
function toObservationDto(key: ClassificationKey, o: ObservationRow) {
  const answered = o.identifiedId !== null
  return {
    position: o.position,
    image: o.image,
    answered,
    correct: o.correct,
    target: answered ? objectInfo(key, o.targetId) : null,
    identified: answered ? objectInfo(key, o.identifiedId!) : null,
    steps: (o.steps ?? []) as unknown as Step[],
    answeredAt: o.answeredAt,
  }
}

function answeredOf(session: SessionRow) {
  const key = keyOf(session)
  return session.observations
    .filter((o) => o.identifiedId !== null)
    .map((o) => ({ family: objectInfo(key, o.targetId).family, correct: o.correct === true }))
}

function toSummary(session: SessionRow) {
  return {
    id: session.id,
    keyName: keyOf(session).name,
    createdAt: session.createdAt,
    finishedAt: session.finishedAt,
    size: session.observations.length,
    ...tally(answeredOf(session)),
  }
}

function toDetail(session: SessionRow) {
  const key = keyOf(session)
  return {
    ...toSummary(session),
    root: key.root,
    observations: session.observations.map((o) => toObservationDto(key, o)),
    families: byFamily(answeredOf(session)),
  }
}

async function findSession(userId: number, id: number): Promise<SessionRow> {
  // Filtrar também por userId: sessões de outros utilizadores dão 404
  const session = await prisma.classificationSession.findFirst({ where: { id, userId }, include })
  if (!session) throw new HttpError(404, 'Sessão de classificação não encontrada')
  return session
}

export async function createSession(userId: number, count: number, key: ClassificationKey = defaultKey) {
  const session = await prisma.classificationSession.create({
    data: {
      userId,
      key: key as unknown as Prisma.InputJsonValue,
      observations: {
        create: drawTargets(key, count).map((t, i) => ({ position: i + 1, targetId: t.objectId, image: t.image })),
      },
    },
    include,
  })
  return toDetail(session)
}

export async function listSessions(userId: number) {
  const sessions = await prisma.classificationSession.findMany({
    where: { userId },
    include,
    orderBy: { createdAt: 'desc' },
  })
  return sessions.map(toSummary)
}

export async function getSession(userId: number, id: number) {
  return toDetail(await findSession(userId, id))
}

export async function answer(userId: number, sessionId: number, position: number, choices: number[]) {
  const session = await findSession(userId, sessionId)
  const observation = session.observations.find((o) => o.position === position)
  if (!observation) throw new HttpError(404, 'Observação não encontrada')

  const result = followPath(keyOf(session).root, choices)
  if (!result) throw new HttpError(400, 'O caminho de decisões não termina num objeto')

  // updateMany com identifiedId null: cada objeto só pode ser respondido uma vez
  const { count } = await prisma.classificationObservation.updateMany({
    where: { id: observation.id, identifiedId: null },
    data: {
      identifiedId: result.objectId,
      correct: result.objectId === observation.targetId,
      steps: result.steps,
      answeredAt: new Date(),
    },
  })
  if (count === 0) throw new HttpError(409, 'Este objeto já foi classificado')

  const pending = await prisma.classificationObservation.count({ where: { sessionId, identifiedId: null } })
  if (pending === 0) {
    await prisma.classificationSession.update({ where: { id: sessionId }, data: { finishedAt: new Date() } })
  }
  return getSession(userId, sessionId)
}

export async function statistics(userId: number) {
  const sessions = await prisma.classificationSession.findMany({
    where: { userId },
    include,
    orderBy: { createdAt: 'desc' },
  })
  const observations = sessions.flatMap(answeredOf)
  return {
    ...tally(observations),
    sessionCount: sessions.length,
    families: byFamily(observations),
    sessions: sessions.map(toSummary),
  }
}

/** Observações respondidas de uma sessão ou de todas, em formato plano, para exportar. */
export async function exportRows(userId: number, sessionId?: number) {
  const sessions = sessionId
    ? [await findSession(userId, sessionId)]
    : await prisma.classificationSession.findMany({ where: { userId }, include, orderBy: { createdAt: 'asc' } })
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true } })

  const rows = sessions.flatMap((session) => {
    const key = keyOf(session)
    return session.observations
      .filter((o) => o.identifiedId !== null)
      .map((o) => {
        const target = objectInfo(key, o.targetId)
        return {
          sessionId: session.id,
          position: o.position,
          answeredAt: o.answeredAt!.toISOString(),
          object: target.name,
          family: target.family,
          identified: objectInfo(key, o.identifiedId!).name,
          correct: o.correct === true,
          decisions: ((o.steps ?? []) as unknown as Step[]).length,
        }
      })
  })
  const observations = rows.map((r) => ({ family: r.family, correct: r.correct }))
  return { user, generatedAt: new Date().toISOString(), summary: tally(observations), families: byFamily(observations), rows }
}
