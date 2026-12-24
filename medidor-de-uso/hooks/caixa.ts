import type { EngineInterface } from 'claude-code'

/** Põe o texto de volta na caixa de mensagem e diz, em uma frase, o que aconteceu. */
export async function devolver($: EngineInterface, texto: string, antes = 'não mandei') {
  const rascunho = (await $.prompt.read().catch(() => ({ text: '' }))).text
  // Sempre no fim: se já houver outra coisa escrita na caixa, ela fica.
  const { isFilled } = await $.prompt.fill({ text: rascunho === '' ? texto : `\n\n${texto}`, mode: 'append' }).catch(() => ({ isFilled: false }))

  return isFilled ? `Pintinho: ${antes}. O texto voltou para a caixa de mensagem.` : `Pintinho: ${antes}, e a caixa de mensagem não aceitou o texto de volta. Aqui está ele, para copiar:\n\n${texto}`
}

async function salvar($: EngineInterface, texto: string) {
  // O próprio app pode já ter devolvido.
  if ((await $.prompt.read().catch(() => ({ text: '' }))).text.includes(texto)) return
  $.ui.log(await devolver($, texto))
}

/** Ao apertar Parar, o app descarta a mensagem que um cartão ainda segurava. Fora do gancho, que já acabou, dá para salvá-la. */
export function salvarDepois($: EngineInterface, texto: string) {
  if (texto !== '') $.clock.after(1, () => void salvar($, texto).catch(() => undefined))
}
