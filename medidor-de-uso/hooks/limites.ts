import type { EngineInterface, SessionPromptCache, SessionRateLimit } from 'claude-code'

import type { Calor, Limite, LimiteNaFaixa } from '../types'

export const NOMES: Record<string, string> = {
  five_hour: 'Limite de 5 h',
  seven_day: 'Limite semanal',
  spend_limit: 'Limite de gasto',
}
const DIAS = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.']
export const MINUTO_MS = 60 * 1000
// Tamanho absoluto: com a janela de 1 milhão, a porcentagem ainda parece pequena quando a releitura já pesa.
export const GRANDE = 180_000
const DIA_MS = 24 * 60 * MINUTO_MS

export const inteiro = (n: number) => Math.min(100, Math.max(0, Math.round(n)))

// "às 14:30" quando falta menos de um dia, "qui., 14:30" quando falta mais.
export const quando = (ms: number, agora: number) => {
  const data = new Date(ms)
  const hora = `${data.getHours()}:${String(data.getMinutes()).padStart(2, '0')}`

  return ms - agora < DIA_MS ? `às ${hora}` : `${DIAS[data.getDay()]}, ${hora}`
}

// O app só conhece os limites depois da primeira resposta de cada conversa. Como eles valem
// para a conta toda, a última leitura fica guardada e serve para as outras conversas.
export const GUARDADOS = 'limites'

export const ler = (rateLimits: readonly SessionRateLimit[], lidoEm: number): Limite[] =>
  rateLimits
    .filter(limite => limite.kind in NOMES)
    .map(limite => {
      const renovaEm = limite.resetsAt === undefined ? NaN : Date.parse(limite.resetsAt)

      return { kind: limite.kind, usado: limite.percentUsed, renovaEm: Number.isNaN(renovaEm) ? null : renovaEm, lidoEm }
    })

const ehLimite = (v: any): v is Limite =>
  typeof v?.kind === 'string' && v.kind in NOMES && typeof v.usado === 'number' && typeof v.lidoEm === 'number' && (v.renovaEm === null || typeof v.renovaEm === 'number')

// Sem a leitura guardada, a faixa segue só com o que a própria conversa sabe.
export async function lembrar($: EngineInterface): Promise<Limite[]> {
  const guardados = await $.store.get(GUARDADOS).catch(() => undefined)

  return Array.isArray(guardados) ? guardados.filter(ehLimite) : []
}

// De cada limite, fica a leitura mais nova; no empate, a da primeira lista.
export const juntar = (...listas: (readonly Limite[])[]): Limite[] =>
  Object.keys(NOMES).flatMap(kind => {
    const [mais] = listas.flat().filter(limite => limite.kind === kind).sort((a, b) => b.lidoEm - a.lidoEm)

    return mais === undefined ? [] : [{ kind, usado: mais.usado, renovaEm: mais.renovaEm, lidoEm: mais.lidoEm }]
  })

export const situar = (limites: readonly Limite[], agora: number): LimiteNaFaixa[] =>
  limites
    // Uma semana sem notícia: melhor não mostrar.
    .filter(limite => agora - Math.max(limite.lidoEm, limite.renovaEm ?? 0) < 7 * DIA_MS)
    .map(limite => ({
      ...limite,
      renovado: limite.renovaEm !== null && limite.renovaEm <= agora,
      antigo: agora - limite.lidoEm > 30 * MINUTO_MS,
    }))

// Enquanto a conversa está em cache, o Claude reaproveita o que já leu. Sem dado do app, não arrisca.
export const medirCalor = (cache: SessionPromptCache | undefined, agora: number): Calor | null => {
  if (cache?.expiresAt === undefined) return null
  const restam = Math.max(0, Math.ceil((cache.expiresAt - agora) / MINUTO_MS))

  return { restam, esfriando: restam > 0 && restam <= (cache.ttl === '1h' ? 10 : 1) }
}
