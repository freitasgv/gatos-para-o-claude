import type { EngineInterface } from 'claude-code'

import type { LimiteNaFaixa } from '../types'
import { inteiro, MINUTO_MS, quando } from './limites'

const JA_AVISADOS = 'avisos'
const ACABANDO = 90
// Só vale contar que renovou para quem chegou perto do fim.
const APERTADO = 70
// O horário de renovação pode vir com pequenas diferenças de uma leitura para outra.
const MESMO_HORARIO = 10 * MINUTO_MS

type Aviso = { gato: string; acabando: (faltam: number, renova: string) => string; renovou: string }
const AVISOS: Record<string, Aviso> = {
  five_hour: {
    gato: 'Ricardo',
    acabando: (faltam, renova) => `MIAU! Só faltam ${faltam}% do limite de 5 h. Renova ${renova}.`,
    renovou: 'Pote cheio! O limite de 5 h renovou.',
  },
  seven_day: {
    gato: 'Cadu',
    acabando: (faltam, renova) => `Acordei só para avisar: faltam ${faltam}% do limite da semana. Renova ${renova}.`,
    renovou: 'Semana nova! O limite semanal renovou.',
  },
}

// Várias conversas abertas percebem o mesmo momento: só a que gravar primeiro avisa.
async function pegarAVez($: EngineInterface, chave: string, renovaEm: number) {
  const { value, version } = await $.store.get(JA_AVISADOS, { isVersioned: true })
  const dados = typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  const ultimo = dados[chave]
  if (typeof ultimo === 'number' && Math.abs(ultimo - renovaEm) < MESMO_HORARIO) return false

  return (await $.store.set(JA_AVISADOS, { ...dados, [chave]: renovaEm }, { ifVersion: version })).isSet
}

// Dentro do app aparece na hora; a notificação do sistema só sai se a pessoa não estiver na conversa.
async function avisar($: EngineInterface, gato: string, texto: string) {
  $.ui.toast(`${gato}: ${texto}`, { timeoutMs: 12_000 })
  await $.ui.notify(texto, { title: gato, delayMs: 5000, untilBack: true })
}

export async function avisarAcabando($: EngineInterface, limites: readonly LimiteNaFaixa[], agora: number) {
  for (const { kind, usado, renovaEm, renovado } of limites) {
    const aviso = AVISOS[kind]
    if (aviso === undefined || renovado || renovaEm === null || usado < ACABANDO) continue
    if (await pegarAVez($, `acabando:${kind}`, renovaEm)) {
      await avisar($, aviso.gato, aviso.acabando(100 - inteiro(usado), quando(renovaEm, agora)))
    }
  }
}

export async function avisarRenovado($: EngineInterface, limites: readonly LimiteNaFaixa[], agora: number) {
  for (const { kind, usado, renovaEm, renovado } of limites) {
    const aviso = AVISOS[kind]
    // Notícia velha não interessa: só nos primeiros dez minutos.
    if (aviso === undefined || !renovado || renovaEm === null || usado < APERTADO || agora - renovaEm > MESMO_HORARIO) continue
    if (await pegarAVez($, `renovou:${kind}`, renovaEm)) await avisar($, aviso.gato, aviso.renovou)
  }
}

/** Mostra um aviso de cada tipo e diz, em uma frase, o que o app respondeu. */
export async function testarAviso($: EngineInterface) {
  $.ui.toast('Ricardo: MIAU! Este é um teste. Os avisos de verdade aparecem aqui.', { timeoutMs: 12_000 })
  const resposta = await $.ui.notify('MIAU! Este é um teste do aviso do sistema.', { title: 'Ricardo' }).catch(() => undefined)

  return resposta?.isSent === true
    ? 'Teste enviado: um aviso dentro do app e um do sistema.'
    : `Teste enviado só dentro do app. O aviso do sistema não saiu (${resposta?.isSent === false ? resposta.reason : 'erro'}).`
}
