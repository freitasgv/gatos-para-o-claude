/** O app junta avisos dele ao texto, antes ou depois; aqui fica só o que a pessoa escreveu. */
export const soDaPessoa = (texto: string) => texto.replace(/<system-reminder>[^]*?<\/system-reminder>/g, ' ').trim()

/** Conversa aberta por outra conversa: não há ninguém olhando para responder. */
export const veioDeOutra = (texto: string) => texto.includes('(from the session that started this one)')

/** O pedido em si: na conversa aberta por outra, ele vem entre um cabeçalho e um rodapé que o app põe. */
export const soOPedido = (texto: string) => {
  const limpo = soDaPessoa(texto)
  if (!veioDeOutra(limpo)) return limpo
  const [, tarefa] = /(?:^|\n)Task:\s*([^]*?)(?:\n\s*Shared notes folder for this group of sessions[^]*)?$/.exec(limpo) ?? []

  return tarefa?.trim() || limpo
}
