import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Andamento, EstadoDaConversa, Progresso } from '../types'
import { descrever, ehBastidor, passosDepois, resumirTitulo } from './passos'
import { soOPedido } from './texto'

const PENSANDO = 'Pensando'
const MAIS_AGENTES = 30

const VAZIO: Progresso = { estado: 'terminou', mudouEm: 0, lacos: {} }
const progresso = atom({ plugin: 'medidor-de-uso', key: 'progresso' } as const, VAZIO, { shape: 'progresso-1' })

export async function lerProgresso($: EngineInterface) {
  return read($, progresso)
}

const novo = (titulo: string, desde: number): Andamento => ({ titulo, passos: [], agora: PENSANDO, desde })

async function mudar($: EngineInterface, laco: string, como: (atual: Andamento) => Andamento) {
  const agora = await $.clock.now()
  await update($, progresso, atual => {
    const lacos = { ...atual.lacos, [laco]: como(atual.lacos[laco] ?? novo('', agora)) }
    // Agentes antigos saem; a conversa, que é a chave vazia, fica sempre.
    for (const id of Object.keys(lacos).filter(id => id !== '').slice(0, -MAIS_AGENTES)) delete lacos[id]

    return { ...atual, lacos }
  })
}

/** Até a versão 1.17, cada conversa deixava aqui um resumo para as outras. Ninguém mais lê: vai embora. */
export async function apagarResumos($: EngineInterface) {
  for (const chave of (await $.store.keys()).filter(nome => nome.startsWith('conversa:'))) await $.store.delete(chave)
}

export async function comecarProgresso($: EngineInterface, texto: string) {
  const agora = await $.clock.now()
  const titulo = resumirTitulo(soOPedido(texto))
  await update($, progresso, ({ lacos }): Progresso => {
    const antes = lacos['']
    // Turno sem mensagem da pessoa (um agente que voltou, por exemplo) continua a mesma tarefa.
    const principal = titulo === '' && antes !== undefined ? { ...antes, agora: PENSANDO } : novo(titulo, agora)

    return { estado: 'trabalhando', mudouEm: agora, lacos: titulo === '' ? { ...lacos, '': principal } : { '': principal } }
  })
}

export async function mudarEstado($: EngineInterface, estado: EstadoDaConversa) {
  const atual = await read($, progresso)
  if (atual.lacos[''] === undefined || atual.estado === estado) return
  const mudouEm = await $.clock.now()
  await update($, progresso, antes => ({ ...antes, estado, mudouEm }))
}

// O que está em uso agora, por chamada: várias ferramentas podem rodar ao mesmo tempo.
const emUso = new Map<string, { laco: string; frase: string }>()

const fraseDe = (laco: string) => {
  const frases = [...emUso.values()].filter(uso => uso.laco === laco).map(({ frase }) => frase)
  const ultima = frases[frases.length - 1]

  return ultima === undefined ? PENSANDO : frases.length === 1 ? ultima : `${ultima} (e mais ${frases.length - 1})`
}

type Chamada = { tool: string; tool_use_id?: string; agentId?: string }

export async function ferramentaComecou($: EngineInterface, e: Chamada) {
  if (ehBastidor(e.tool) || e.tool_use_id === undefined) return
  const laco = e.agentId ?? ''
  emUso.set(e.tool_use_id, { laco, frase: descrever(e.tool, e) })
  await mudar($, laco, atual => ({ ...atual, agora: fraseDe(laco) }))
}

export async function ferramentaTerminou($: EngineInterface, e: Chamada, resultado: unknown) {
  const laco = e.agentId ?? ''
  if (e.tool_use_id !== undefined) emUso.delete(e.tool_use_id)
  const antes = (await read($, progresso)).lacos[laco]
  const passos = passosDepois(antes?.passos ?? [], e.tool, e, resultado)
  if (passos === undefined && ehBastidor(e.tool)) return

  const intro = e.tool === 'mcp__ccd_turn__update_plan' ? (e as { intro?: unknown }).intro : undefined
  await mudar($, laco, atual => ({
    ...atual,
    ...(passos === undefined ? {} : { passos }),
    ...(typeof intro === 'string' && intro.trim() !== '' ? { titulo: resumirTitulo(intro) } : {}),
    agora: fraseDe(laco),
  }))
}
