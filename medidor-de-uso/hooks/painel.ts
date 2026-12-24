import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

export const PAINEL = 'pspsps'

const fechado = atom({ plugin: 'medidor-de-uso', key: 'painelFechado' } as const, false, { shape: 'fechado-1' })

export async function abrirPainel($: EngineInterface) {
  await update($, fechado, () => false)
  await $.ui.open({ id: PAINEL, title: 'Pspsps' })
}

/** Ao abrir uma conversa o painel já vem junto; fechado pela pessoa, espera o próximo pedido dela. */
export async function abrirSozinho($: EngineInterface) {
  if (!(await read($, fechado))) await $.ui.open({ id: PAINEL, title: 'Pspsps' })
}

/** A cada pedido o painel volta. Já aberto, mesmo atrás de outra aba, fica onde a pessoa o deixou. */
export async function abrirParaATarefa($: EngineInterface) {
  const abertos = await $.ui.panes()
  if (!abertos.some(({ id }) => id === PAINEL)) await abrirPainel($)
}

/** Dá para responder pelo painel: ele está aberto e alguma tela o desenha. */
export async function painelNaTela($: EngineInterface) {
  return (await $.ui.panes().catch(() => [])).some(({ id, isPlaced }) => id === PAINEL && isPlaced)
}

export async function marcarFechado($: EngineInterface) {
  await update($, fechado, () => true)
}

export async function estaFechado($: EngineInterface) {
  return read($, fechado)
}

/** "pspsps" escrito como mensagem, com ou sem barra. */
export const chamaOsGatos = (texto: string) => /^\s*\/?(?:ps){2,}p?s*[\s!.🐱]*$/iu.test(texto)
export const pedeAreia = (texto: string) => /^\s*\/?(?:caixa\s+de\s+)?areia[\s!.🐱]*$/iu.test(texto)
