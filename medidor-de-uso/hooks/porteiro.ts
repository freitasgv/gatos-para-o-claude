import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Pedido, Porteiro } from '../types'
import { descrever, ehBastidor } from './passos'

// O Cadu na porta: anota o que o app decidiu sobre cada permissão. Só olha, nunca decide.

const NINGUEM: Porteiro = { direto: 0, conferido: 0, barrado: 0, recentes: [] }
const porteiro = atom({ plugin: 'medidor-de-uso', key: 'porteiro' } as const, NINGUEM, { shape: 'porteiro-2' })
export const QUANTOS_RECENTES = 24
const MAIS_NA_PORTA = 200

export async function lerPorteiro($: EngineInterface) {
  return read($, porteiro)
}

/** Uma permissão negada não chega a rodar. `ask` é o que alguém, ou o modo automático, olhou antes. */
export const comoPassou = (decisao: string, rodou: boolean): Pedido['como'] => (decisao === 'allow' ? 'direto' : decisao === 'ask' && rodou ? 'conferido' : 'barrado')

// Os pedidos que ainda estão na porta. Fica fora do estado do app, para a permissão não esperar por nada.
const naPorta = new Map<string, { decisao: string; oque: string; rodou: boolean }>()
// Pergunta para a pessoa não é pedido de permissão.
const naoConta = (ferramenta: string) => ehBastidor(ferramenta) || ferramenta === 'AskUserQuestion'

/** Anota a decisão que o app acabou de tomar. Não espera por nada nem devolve nada: a permissão segue igual. */
export function chegouNaPorta(e: { tool: string; tool_use_id?: string; op?: string; input: unknown }, decisao: string) {
  if (e.tool_use_id === undefined || e.op !== undefined || naoConta(e.tool)) return
  // O mesmo pedido pode ser visto de novo depois de liberado; continua valendo que alguém olhou.
  if (naPorta.get(e.tool_use_id)?.decisao === 'ask' && decisao === 'allow') return
  naPorta.set(e.tool_use_id, { decisao, oque: descrever(e.tool, e.input ?? {}), rodou: false })
  const [maisAntigo] = naPorta.keys()
  if (naPorta.size > MAIS_NA_PORTA && maisAntigo !== undefined) naPorta.delete(maisAntigo)
}

export function rodou(id: string) {
  const pedido = naPorta.get(id)
  if (pedido !== undefined) pedido.rodou = true
}

/** A ferramenta acabou, ou foi recusada: o pedido sai da porta e vira patinha. */
export async function saiuDaPorta($: EngineInterface, id: string) {
  const pedido = naPorta.get(id)
  if (pedido === undefined) return
  naPorta.delete(id)

  const quando = await $.clock.now()
  const como = comoPassou(pedido.decisao, pedido.rodou)
  await update($, porteiro, atual => ({
    ...atual,
    [como]: atual[como] + 1,
    recentes: [...atual.recentes, { quando, como, oque: pedido.oque }].slice(-QUANTOS_RECENTES),
  }))
}

/** Pedido novo da pessoa: a contagem recomeça, como a lista de arquivos. */
export async function zerarPorteiro($: EngineInterface) {
  await update($, porteiro, () => NINGUEM)
}
