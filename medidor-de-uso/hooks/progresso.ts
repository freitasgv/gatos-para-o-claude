import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Andamento, EstadoDaConversa, Progresso, Vizinha } from '../types'
import { MINUTO_MS } from './limites'
import { contarPassos, descrever, ehBastidor, passosDepois, resumirTitulo } from './passos'
import { soOPedido } from './texto'

const PENSANDO = 'Pensando'
const PREFIXO = 'conversa:'
const PUBLICA_A_CADA_MS = 8000
export const SEM_NOTICIAS_MS = 3 * MINUTO_MS
const MOSTRA_POR_MS = 12 * 60 * MINUTO_MS
const MAIS_AGENTES = 30

const VAZIO: Progresso = { estado: 'terminou', mudouEm: 0, lacos: {} }
const progresso = atom({ plugin: 'medidor-de-uso', key: 'progresso' } as const, VAZIO, { shape: 'progresso-1' })
const vizinhas = atom({ plugin: 'medidor-de-uso', key: 'vizinhas' } as const, [] as Vizinha[], { shape: 'vizinhas-1' })

export async function lerProgresso($: EngineInterface) {
  return read($, progresso)
}
export async function lerVizinhas($: EngineInterface) {
  return read($, vizinhas)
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

let publicouEm = 0

/** Deixa o resumo desta conversa onde as outras possam ver. */
export async function publicar($: EngineInterface, jaJa = false) {
  const agora = await $.clock.now()
  if (!jaJa && agora - publicouEm < PUBLICA_A_CADA_MS) return
  const { estado, mudouEm, lacos } = await read($, progresso)
  const principal = lacos['']
  if (principal === undefined) return
  publicouEm = agora

  const id = await $.session.id()
  const pasta = (await $.session.root()).split(/[\\/]/).filter(Boolean).pop() ?? ''
  const resumo: Vizinha = {
    id,
    lugar: pasta === '' || /^scratch-\d{4}/.test(pasta) ? 'Conversa sem pasta' : pasta,
    titulo: principal.titulo,
    ...contarPassos(principal.passos),
    agora: principal.agora,
    estado,
    mudouEm,
    visto: agora,
  }
  await $.store.set(PREFIXO + id, resumo)
}

const ehVizinha = (v: any): v is Vizinha =>
  typeof v?.id === 'string' && typeof v.lugar === 'string' && typeof v.titulo === 'string' && typeof v.agora === 'string' && typeof v.feitos === 'number' &&
  typeof v.total === 'number' && typeof v.visto === 'number' && typeof v.mudouEm === 'number' && ['trabalhando', 'esperando', 'terminou'].includes(v.estado)

/** Lê o que as outras conversas deixaram e joga fora o que já é velho. */
export async function chamarVizinhas($: EngineInterface) {
  const [eu, agora, chaves] = [await $.session.id(), await $.clock.now(), await $.store.keys()]
  const achadas: Vizinha[] = []
  for (const chave of chaves.filter(chave => chave.startsWith(PREFIXO))) {
    const v = await $.store.get(chave)
    if (!ehVizinha(v) || agora - v.visto > MOSTRA_POR_MS) await $.store.delete(chave)
    else if (v.id !== eu) achadas.push(v)
  }
  if (JSON.stringify(achadas) !== JSON.stringify(await read($, vizinhas))) await update($, vizinhas, () => achadas)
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
  await publicar($, true)
}

export async function mudarEstado($: EngineInterface, estado: EstadoDaConversa) {
  const atual = await read($, progresso)
  if (atual.lacos[''] === undefined || atual.estado === estado) return
  const mudouEm = await $.clock.now()
  await update($, progresso, antes => ({ ...antes, estado, mudouEm }))
  await publicar($, true)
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
  await publicar($)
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
  if (laco === '') await publicar($, passos !== undefined)
}
