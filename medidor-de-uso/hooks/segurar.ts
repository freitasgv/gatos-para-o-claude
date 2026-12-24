import type { EngineInterface } from 'claude-code'

// A única peça que segura mensagens. A porta e o bilhete têm cartões próprios, mas a espera é esta.
export const ESPERA_MS = 60 * 1000
// Cartão que nenhuma tela desenhou até aqui não vai ser respondido: a mensagem segue.
export const SEM_TELA_MS = 4 * 1000
// Na primeira mensagem a tela ainda está chegando, então a folga é maior.
export const TELA_CHEGANDO_MS = 10 * 1000

const nada = () => undefined
let soltar: () => void = nada
let desenhado = 0
let tocado = false
let resposta: { desde: number; valor: unknown } | null = null

/** Quem desenha o cartão que apareceu em `desde` avisa aqui que ele está na tela. */
export function marcarDesenhado(desde: number) {
  desenhado = desde
}

/** A pessoa está mexendo no cartão: o prazo recomeça. */
export function adiar() {
  tocado = true
}

/** Entrega o clique a quem espera. Vai por aqui porque um gancho não enxerga o que outro grava no estado depois que ele começou. */
export function liberar(desde: number, valor: unknown = null) {
  resposta = { desde, valor }
  soltar()
}

type Depois = (ms: number, fn: () => void) => { cancel: () => void }

/** Espera um clique no cartão que apareceu em `desde`, por no máximo `ms`. Fica em `$` porque só assim a espera não conta no prazo do gancho. */
export async function esperarClique(depois: Depois, desde: number, ms: number) {
  // O clique pode chegar logo antes de a espera começar.
  if (resposta?.desde === desde) return
  await new Promise<void>(pronto => {
    const fim = depois(ms, () => soltar())
    soltar = () => {
      soltar = nada
      fim.cancel()
      pronto()
    }
  })
}

/** Mostra um cartão e segura a mensagem até a resposta, o prazo, a falta de tela ou a pessoa apertar Parar. Devolve a resposta, se houve. */
export async function segurar<T>($: EngineInterface, desde: number, sinal: AbortSignal, mostrar: () => Promise<void>, semTela = SEM_TELA_MS): Promise<{ valor: T } | null> {
  resposta = null
  desenhado = 0
  tocado = false
  await mostrar()
  const parar = () => soltar()
  sinal.addEventListener('abort', parar)
  try {
    // Em fatias, porque o app corta uma espera longa.
    let inicio = desde
    for (let passou = 0; passou < ESPERA_MS && resposta === null && !sinal.aborted; ) {
      if (passou >= semTela && desenhado !== desde) break
      const ateDesistir = passou < semTela ? semTela - passou : ESPERA_MS
      await $.espera.clique({ desde, ms: Math.min(SEM_TELA_MS, ateDesistir, ESPERA_MS - passou) })
      const agora = await $.clock.now()
      if (tocado) inicio = agora
      tocado = false
      passou = agora - inicio
    }

    return resposta as { valor: T } | null
  } finally {
    sinal.removeEventListener('abort', parar)
  }
}
