import { atom, read, update } from 'claude-code'
import type { EngineInterface, TurnStepChunk } from 'claude-code'

import type { AoVivo } from '../types'
import { arquivosDepois, ehEscrita, fotografar, novoLeitor } from './codigo'

const NADA: AoVivo = { escritas: {}, arquivos: [], aberto: null }
const aoVivo = atom({ plugin: 'medidor-de-uso', key: 'aoVivo' } as const, NADA, { shape: 'aovivo-1' })
// Devagar o bastante para não pesar no app, rápido o bastante para parecer que se digita.
const QUADRO_MS = 400

export async function lerAoVivo($: EngineInterface) {
  return read($, aoVivo)
}

type EmCurso = { id: string; ferramenta: string; indice: number; leitor: ReturnType<typeof novoLeitor>; mudou: boolean }
// Um por laço: a conversa e cada agente escrevem uma coisa de cada vez.
const emCurso = new Map<string, EmCurso>()
let quadros: { cancel: () => void } | undefined

async function mostrar($: EngineInterface) {
  const novas = [...emCurso].filter(([, curso]) => curso.mudou)
  if (novas.length === 0) return
  const fotos = novas.map(([laco, curso]) => {
    curso.mudou = false

    return [laco, fotografar(curso.id, curso.ferramenta, curso.leitor.campos)] as const
  })
  await update($, aoVivo, atual => ({ ...atual, escritas: { ...atual.escritas, ...Object.fromEntries(fotos) } }))
}

/** Olha um pedaço da resposta que está passando. Não espera por nada: a resposta nunca fica presa aqui. */
export function espiar($: EngineInterface, laco: string, pedaco: TurnStepChunk) {
  if (pedaco.kind === 'tool') {
    if (!ehEscrita(pedaco.name)) return
    emCurso.set(laco, { id: pedaco.id, ferramenta: pedaco.name, indice: pedaco.index, leitor: novoLeitor(), mudou: false })
    quadros ??= $.clock.every(QUADRO_MS, () => void mostrar($).catch(() => undefined))
    return
  }
  if (pedaco.kind !== 'input') return
  const curso = emCurso.get(laco)
  if (curso === undefined || curso.indice !== pedaco.index) return
  curso.leitor.receber(pedaco.json)
  curso.mudou = true
}

/** O passo acabou de chegar inteiro: mostra o último quadro e desliga o relógio quando ninguém mais escreve. */
export function pararDeEspiar($: EngineInterface, laco: string) {
  if (!emCurso.has(laco)) return
  void mostrar($)
    .catch(() => undefined)
    .then(() => {
      emCurso.delete(laco)
      if (emCurso.size > 0) return
      quadros?.cancel()
      quadros = undefined
    })
}

/** A ferramenta rodou: o código sai do quadro ao vivo e a mudança entra na lista de arquivos. */
export async function escritaTerminou($: EngineInterface, e: { tool: string; tool_use_id?: string; agentId?: string }, resultado: unknown) {
  const atual = await read($, aoVivo)
  const laco = e.agentId ?? ''
  const eraEsta = atual.escritas[laco]?.id !== undefined && atual.escritas[laco]?.id === e.tool_use_id
  const arquivos = arquivosDepois(atual.arquivos, e.tool, e, resultado)
  if (!eraEsta && arquivos === undefined) return
  await update($, aoVivo, antes => {
    const escritas = { ...antes.escritas }
    if (eraEsta) delete escritas[laco]

    return { ...antes, escritas, arquivos: arquivosDepois(antes.arquivos, e.tool, e, resultado) ?? antes.arquivos }
  })
}

/** Tarefa nova pedida pela pessoa: a lista de arquivos recomeça. */
export async function zerarAoVivo($: EngineInterface) {
  await update($, aoVivo, () => NADA)
}

/** Fim da tarefa: nada mais está sendo escrito, mas os arquivos continuam na lista. */
export async function apagarEscritas($: EngineInterface) {
  if (Object.keys((await read($, aoVivo)).escritas).length > 0) await update($, aoVivo, atual => ({ ...atual, escritas: {} }))
}

export async function abrirArquivo($: EngineInterface, caminho: string) {
  await update($, aoVivo, atual => ({ ...atual, aberto: atual.aberto === caminho ? null : caminho }))
}
