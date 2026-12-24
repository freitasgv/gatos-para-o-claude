import { atom, read, update } from 'claude-code'
import type { EngineInterface, PromptSubmitInput, RenderInput, SessionPromptCache } from 'claude-code'

import type { Porta } from '../types'
import { contarTokens } from './areia-painel'
import { devolver, salvarDepois } from './caixa'
import { ALTURA, GATOS, LARGURA } from './gatos'
import { GRANDE, MINUTO_MS } from './limites'
import { guardarBasico } from './mimir'
import { liberar, marcarDesenhado, segurar } from './segurar'
import { soDaPessoa } from './texto'

const PREFIXO = 'cache:'
const GUARDA_POR_MS = 60 * 24 * 60 * MINUTO_MS

const NADA: Porta = { cartao: null, perguntouPor: null }
const porta = atom({ plugin: 'medidor-de-uso', key: 'porta' } as const, NADA, { shape: 'porta-1' })

type Anotado = { expiresAt: number; ttl: SessionPromptCache['ttl']; tokens: number }
const ehAnotado = (v: any): v is Anotado => typeof v?.expiresAt === 'number' && typeof v.tokens === 'number' && (v.ttl === '5m' || v.ttl === '1h')

let anotado: string | null = null

/** O app esquece o cache ao fechar a conversa; a hora em que ele vence fica guardada para quando ela reabrir. */
export async function anotarCache($: EngineInterface) {
  const { context, promptCache } = await $.session.usage()
  if (promptCache?.expiresAt === undefined) return
  const novo: Anotado = { expiresAt: promptCache.expiresAt, ttl: promptCache.ttl, tokens: promptCache.recacheTokens ?? context.tokens ?? 0 }
  const texto = JSON.stringify(novo)
  if (texto === anotado) return
  await $.store.set(PREFIXO + (await $.session.id()), novo)
  anotado = texto
}

/** O cache como o app o vê ou, em conversa reaberta, como ficou anotado. Sem nenhum dos dois não se sabe, e não se afirma. */
export async function lembrarCache($: EngineInterface, doApp: SessionPromptCache | undefined): Promise<SessionPromptCache | undefined> {
  if (doApp !== undefined) return doApp
  const guardado = await $.store.get(PREFIXO + (await $.session.id())).catch(() => undefined)

  return ehAnotado(guardado) ? { isWarm: false, expiresAt: guardado.expiresAt, ttl: guardado.ttl, recacheTokens: guardado.tokens } : undefined
}

/** A conversa encolheu: o tamanho anotado não vale mais, só a hora. */
export async function esquecerTamanho($: EngineInterface) {
  const chave = PREFIXO + (await $.session.id())
  const guardado = await $.store.get(chave)
  if (ehAnotado(guardado)) await $.store.set(chave, { ...guardado, tokens: 0 })
  anotado = null
}

export async function limparAnotacoes($: EngineInterface) {
  const agora = await $.clock.now()
  for (const chave of (await $.store.keys()).filter(nome => nome.startsWith(PREFIXO))) {
    const v = await $.store.get(chave)
    if (!ehAnotado(v) || agora - v.expiresAt > GUARDA_POR_MS) await $.store.delete(chave)
  }
}

type Resposta = 'mandar' | 'mimir' | 'cancelar'
type Batida = { perguntou: boolean; drop?: string }
const SEGUE: Batida = { perguntou: false }

/** Conversa grande que esfriou: pergunta antes de reler tudo. `drop` só quando a pessoa clicou em Cancelar ou A mimir. */
export async function baterNaPorta($: EngineInterface, e: Pick<PromptSubmitInput, 'text' | 'attachments' | 'turnId'>, sinal: AbortSignal): Promise<Batida> {
  if (e.turnId !== undefined || (e.attachments?.length ?? 0) > 0) return SEGUE
  const { context, promptCache } = await $.session.usage()
  const cache = await lembrarCache($, promptCache)
  const desde = await $.clock.now()
  if (cache?.expiresAt === undefined || cache.expiresAt > desde) return SEGUE
  const tokens = cache.recacheTokens ?? context.tokens ?? 0
  const esfriouEm = cache.expiresAt
  const antes = await read($, porta)
  if (tokens < GRANDE || antes.perguntouPor === esfriouEm || antes.cartao !== null) return SEGUE

  try {
    const clique = await segurar<Resposta>($, desde, sinal, async () => {
      await update($, porta, () => ({ cartao: { desde, tokens }, perguntouPor: esfriouEm }))
    })
    if (clique?.valor === 'cancelar') return { perguntou: true, drop: await devolver($, soDaPessoa(e.text)) }
    if (clique?.valor === 'mimir') {
      const guardado = await guardarBasico($, soDaPessoa(e.text))

      return { perguntou: true, drop: await devolver($, soDaPessoa(e.text), guardado === null ? 'não consegui guardar o bilhete e não mandei a mensagem' : 'guardei onde você parou, com esta mensagem junto, sem gastar nada. Abra uma conversa nova e clique em Acordar') }
    }
    if (clique === null && sinal.aborted) salvarDepois($, soDaPessoa(e.text))
  } finally {
    await update($, porta, () => ({ cartao: null, perguntouPor: esfriouEm }))
  }

  return { perguntou: true }
}

async function responder($: EngineInterface, desde: number, resposta: Resposta) {
  // Um clique atrasado, em cartão que já saiu, não muda nada.
  if ((await read($, porta)).cartao?.desde !== desde) return
  await update($, porta, atual => ({ ...atual, cartao: null }))
  liberar(desde, resposta)
}

export async function desenharPorta($: EngineInterface, e: RenderInput<'AbovePrompt'>, usado: number) {
  const { cartao } = await read($, porta)
  if (cartao === null) return null
  if (!e.props.isCollapsed) marcarDesenhado(cartao.desde)
  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg

  return (
    <Box gap={1} alignItems="center" flexWrap="wrap">
      {Svg === null ? null : <Svg source={GATOS.pintinho.desenhar(usado, true)} alt="Pintinho na porta" width={56} height={(56 * ALTURA) / LARGURA} />}
      <Box flexDirection="column">
        <Text>{`Pintinho na porta: a conversa esfriou. Mandar agora relê ${contarTokens(cartao.tokens)}.`}</Text>
        <Text size="footnote" dimColor>
          Sem resposta em 1 min, a mensagem segue.
        </Text>
      </Box>
      <Box gap={1}>
        <Button key="porta-mandar" label="Mandar assim mesmo" variant="primary" onPress={() => responder($, cartao.desde, 'mandar')} />
        <Button key="porta-mimir" label="A mimir" onPress={() => responder($, cartao.desde, 'mimir')} />
        <Button key="porta-cancelar" label="Cancelar" onPress={() => responder($, cartao.desde, 'cancelar')} />
      </Box>
    </Box>
  )
}
