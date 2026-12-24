import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, RenderInput } from 'claude-code'

import type { Agente, Agentes, EstadoDoAgente } from '../types'
import { ALTURA_FILHOTE, filhote, LARGURA_FILHOTE, QUANTAS_PELAGENS } from './gatos'
import type { Cena } from './gatos'
import { MINUTO_MS } from './limites'
import { abrirPainel } from './painel'

const RONDA_MS = 5000
const RECENTE_MS = 2 * MINUTO_MS
const MAIS_ANTIGOS = 12

const agentes = atom({ plugin: 'medidor-de-uso', key: 'agentes' } as const, { lista: [], vistoEm: 0 } as Agentes, { shape: 'agentes-1' })

const ESTADOS: Record<AgentInfo['status'], EstadoDoAgente> = {
  pending: 'trabalhando',
  running: 'trabalhando',
  waiting: 'esperando',
  idle: 'esperando',
  completed: 'terminou',
  failed: 'falhou',
  killed: 'interrompido',
}
export const CENAS: Record<EstadoDoAgente, Cena> = { trabalhando: 'trabalhando', esperando: 'esperando', terminou: 'terminou', falhou: 'falhou', interrompido: 'falhou' }

export const emAtividade = ({ estado }: Agente) => estado === 'trabalhando' || estado === 'esperando'
const recente = ({ acabou }: Agente, agora: number) => acabou !== null && agora - acabou < RECENTE_MS

const acompanhar = (infos: readonly AgentInfo[], antes: readonly Agente[], agora: number): Agente[] => {
  const conhecidos = new Map(antes.map(agente => [agente.id, agente]))
  let proxima = antes.length === 0 ? 0 : (antes[antes.length - 1]?.pelagem ?? 0) + 1

  const vistos = infos.map((info): Agente => {
    const conhecido = conhecidos.get(info.id)
    const estado = ESTADOS[info.status] ?? 'trabalhando'
    const ativo = estado === 'trabalhando' || estado === 'esperando'

    return {
      id: info.id,
      tarefa: info.description || info.type,
      tipo: info.type,
      estado,
      fazendo: info.label === info.description ? '' : (info.label.split('\n')[0] ?? '').slice(0, 140),
      comecou: info.startTime,
      acabou: ativo ? null : (conhecido?.acabou ?? (conhecido === undefined ? null : agora)),
      tokens: info.tokenCount,
      pelagem: conhecido?.pelagem ?? proxima++ % QUANTAS_PELAGENS,
    }
  })
  // O app esquece um agente um tempo depois do fim; o painel guarda os últimos.
  const esquecidos = antes
    .filter(({ id }) => !infos.some(info => info.id === id))
    .map((agente): Agente => (emAtividade(agente) ? { ...agente, estado: 'terminou', acabou: agora } : agente))
  const todos = [...esquecidos, ...vistos].sort((a, b) => a.comecou - b.comecou)
  const encerrados = todos.filter(agente => !emAtividade(agente)).slice(-MAIS_ANTIGOS)

  return todos.filter(agente => emAtividade(agente) || encerrados.includes(agente))
}

let ronda: { cancel: () => void } | undefined

export async function lerAgentes($: EngineInterface) {
  return read($, agentes)
}

/** Olha a lista de agentes do app e, enquanto houver algum trabalhando, volta a olhar de tempos em tempos. */
export async function olharAgentes($: EngineInterface, acabouDeChegar = false) {
  const infos = await $.agent.list()
  const antes = await read($, agentes)
  if (infos.length === 0 && antes.lista.length === 0 && !acabouDeChegar) return

  const agora = await $.clock.now()
  const lista = acompanhar(infos, antes.lista, agora)
  const ocupados = acabouDeChegar || lista.some(emAtividade)
  if (ocupados || antes.lista.some(agente => recente(agente, antes.vistoEm)) || JSON.stringify(lista) !== JSON.stringify(antes.lista)) {
    await update($, agentes, () => ({ lista, vistoEm: agora }))
  }

  if (ocupados) {
    ronda ??= $.clock.every(RONDA_MS, () => void olharAgentes($).catch(() => undefined))
  } else {
    ronda?.cancel()
    ronda = undefined
  }
}

export const duracao = (ms: number) => {
  const segundos = Math.max(0, Math.round(ms / 1000))
  if (segundos < 60) return `${segundos} s`
  const minutos = Math.floor(segundos / 60)

  return minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${minutos % 60} min`
}

const contar = (tokens: number) =>
  tokens < 1000 ? `${tokens} tokens` : tokens < 1_000_000 ? `${Math.round(tokens / 1000)} mil tokens` : `${(tokens / 1_000_000).toFixed(1).replace('.', ',')} mi de tokens`

const FRASES: Record<EstadoDoAgente, (tempo: string) => string> = {
  trabalhando: tempo => `trabalhando há ${tempo}`,
  esperando: tempo => `esperando · começou há ${tempo}`,
  terminou: tempo => (tempo === '' ? 'terminou' : `terminou em ${tempo}`),
  falhou: tempo => (tempo === '' ? 'parou com erro' : `parou com erro depois de ${tempo}`),
  interrompido: tempo => (tempo === '' ? 'foi interrompido' : `foi interrompido depois de ${tempo}`),
}

export const situacao = (agente: Agente, agora: number) => {
  const tempo = emAtividade(agente) ? duracao(agora - agente.comecou) : agente.acabou === null ? '' : duracao(agente.acabou - agente.comecou)

  return [
    FRASES[agente.estado](tempo),
    ...(agente.tokens > 0 ? [contar(agente.tokens)] : []),
  ].join(' · ')
}

const resumo = (trabalhando: number, prontos: number) =>
  [
    ...(trabalhando > 0 ? [`${trabalhando} ${trabalhando === 1 ? 'agente trabalhando' : 'agentes trabalhando'}`] : []),
    ...(prontos > 0 ? [trabalhando > 0 ? `${prontos} já ${prontos === 1 ? 'terminou' : 'terminaram'}` : `${prontos} ${prontos === 1 ? 'agente terminou' : 'agentes terminaram'}`] : []),
  ].join(' · ')

/** A fileira de filhotes embaixo dos gatos; nada quando não há agente por perto. */
export async function desenharFileira($: EngineInterface, e: RenderInput<'AbovePrompt'>) {
  const { lista } = await read($, agentes)
  const agora = await $.clock.now()
  const porPerto = lista.filter(agente => emAtividade(agente) || recente(agente, agora))
  if (porPerto.length === 0) return null

  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const ativos = porPerto.filter(emAtividade).length

  return (
    <Box gap={1} alignItems="center" flexWrap="wrap">
      {Svg === null
        ? null
        : porPerto.slice(-6).map(({ pelagem, estado, tarefa }) => (
            <Svg source={filhote(pelagem, CENAS[estado])} alt={`${tarefa}: ${estado}`} width={36} height={(36 * ALTURA_FILHOTE) / LARGURA_FILHOTE} />
          ))}
      <Text size="footnote">{resumo(ativos, porPerto.length - ativos)}</Text>
      <Button key="ver-filhotes" label="Pspsps" onPress={() => abrirPainel($)} />
    </Box>
  )
}
