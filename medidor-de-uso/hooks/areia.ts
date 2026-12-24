import { atom, read, update } from 'claude-code'
import type { EngineInterface, SessionMessage } from 'claude-code'

import type { Areia, Bloco } from '../types'
import { descrever } from './passos'
import { soDaPessoa } from './texto'

/** O que acompanha o /compact para dizer que é a caixa de areia, e não um resumo. */
export const SENHA = 'caixa de areia'
const MARCA = '[Enterrado na caixa de areia'
const PEQUENO = 600
const LETRAS_POR_TOKEN = 3.6
const TOKENS_DE_IMAGEM = 1500
const MAIS_BLOCOS = 60
// O que ainda está quente na cabeça do Claude não entra: a última mensagem da pessoa em diante.
const PROTEGIDOS = 1

const VAZIA: Areia = { blocos: [], escolhas: {}, protegidos: 0, limpeza: null }
const areia = atom({ plugin: 'medidor-de-uso', key: 'areia' } as const, VAZIA, { shape: 'areia-1' })

export async function lerAreia($: EngineInterface) {
  return read($, areia)
}

const caminhoDe = (entrada: any) => (typeof entrada?.file_path === 'string' ? entrada.file_path.replaceAll('\\', '/').toLowerCase() : '')
const temImagem = (resultado: unknown): boolean => {
  if (Array.isArray(resultado)) return resultado.some(temImagem)
  const r = resultado as any

  return r?.type === 'image' || (typeof r?.content === 'object' && r.content !== null && temImagem(r.content))
}
export const emTokens = (letras: number) => Math.round(letras / LETRAS_POR_TOKEN)
// Linhas que o app escreve no lugar da pessoa: comandos, "parou" e onde ficou uma imagem.
const DO_APP = /^(?:<|\[Request interrupted|\[Image: source:)/

export const ehPedido = (m: SessionMessage) => {
  // O aviso do app pode vir antes do pedido: sem tirá-lo, a mensagem inteira pareceria do app.
  const texto = soDaPessoa(m.text)

  return m.role === 'user' && (m.toolResults ?? []).length === 0 && texto !== '' && !DO_APP.test(texto)
}

const BUSCAS = /^(Grep|Glob|LS|ToolSearch|WebSearch)$/
const COMANDOS = /^(Bash|PowerShell)$/
// Respostas da pessoa e relatórios de agentes costumam ser o que importa.
const NUNCA = /^(AskUserQuestion|ExitPlanMode)$/

/** Lista as saídas de ferramentas da conversa, com o motivo de cada sugestão. Não olha as mensagens: elas sempre ficam. */
export const listarBlocos = (mensagens: readonly SessionMessage[]): { blocos: Bloco[]; protegidos: number } => {
  const usos = new Map<string, { tool: string; entrada: any; ordem: number; turno: number }>()
  const pedidos: string[] = []
  let ordem = 0
  const saidas: { id: string; texto: string; erro: boolean; imagem: boolean }[] = []
  for (const m of mensagens) {
    if (ehPedido(m)) pedidos.push(soDaPessoa(m.text).split('\n')[0] ?? '')
    for (const { tool_use_id, tool, input } of m.toolUses) usos.set(tool_use_id, { tool, entrada: input, ordem: ordem++, turno: pedidos.length })
    for (const r of m.toolResults ?? []) saidas.push({ id: r.tool_use_id, texto: r.text, erro: r.isError, imagem: r.text.length < 400 && temImagem(r.result) })
  }

  const ultimoTurno = pedidos.length
  // Quando cada arquivo foi lido ou mudado pela última vez.
  const ultimoToque = new Map<string, number>()
  for (const { tool, entrada, ordem: vez } of usos.values()) if (/^(Read|Edit|Write|NotebookEdit)$/.test(tool) && caminhoDe(entrada) !== '') ultimoToque.set(caminhoDe(entrada), vez)

  const blocos: Bloco[] = []
  let protegidos = 0
  for (const { id, texto, erro, imagem } of saidas) {
    const uso = usos.get(id)
    const tokens = imagem ? TOKENS_DE_IMAGEM : emTokens(texto.length)
    if (uso === undefined || NUNCA.test(uso.tool) || texto.startsWith(MARCA) || (!imagem && texto.length < PEQUENO)) continue
    if (ultimoTurno - uso.turno < PROTEGIDOS) {
      protegidos += tokens
      continue
    }
    const { tool, entrada, turno } = uso
    const motivo = erro
      ? 'erro antigo'
      : imagem
        ? 'imagem antiga'
        : tool === 'Read' && (ultimoToque.get(caminhoDe(entrada)) ?? -1) > uso.ordem
          ? 'versão antiga do arquivo'
          : BUSCAS.test(tool)
            ? 'busca intermediária'
            : COMANDOS.test(tool)
              ? 'saída de comando antiga'
              : null
    blocos.push({ id, frase: descrever(tool, entrada), tokens, motivo, turno, pedido: (pedidos[turno - 1] ?? '').slice(0, 90) })
  }

  return { blocos: blocos.sort((a, b) => b.tokens - a.tokens).slice(0, MAIS_BLOCOS), protegidos }
}

export const vaiSair = ({ escolhas }: Pick<Areia, 'escolhas'>, bloco: Bloco) => escolhas[bloco.id] ?? bloco.motivo !== null

export async function varrer($: EngineInterface) {
  const { blocos, protegidos } = listarBlocos(await $.session.messages())
  await update($, areia, atual => ({ ...atual, blocos, protegidos }))
}

export async function escolher($: EngineInterface, ids: readonly string[], sai: boolean) {
  await update($, areia, atual => ({ ...atual, escolhas: { ...atual.escolhas, ...Object.fromEntries(ids.map(id => [id, sai])) } }))
}

export async function soSugestoes($: EngineInterface) {
  await update($, areia, atual => ({ ...atual, escolhas: {} }))
}

/** Pede a limpeza. O app só compacta com a conversa parada, então no meio de uma tarefa ela fica para o fim. */
export async function pedirLimpeza($: EngineInterface) {
  await $.command.run({ command: 'compact', args: SENHA })
}

// Junto do histórico da conversa, que dura tanto quanto ela; sem histórico, na pasta temporária da sessão.
async function pastaDaAreia($: EngineInterface) {
  const { transcriptPath, scratchpadDir } = await $.session.info()
  const base = transcriptPath === '' ? scratchpadDir : transcriptPath.replace(/\.jsonl$/, '')

  return base === undefined ? null : `${base.replaceAll('\\', '/')}/caixa-de-areia`
}

async function guardar($: EngineInterface, pasta: string, id: string, texto: string) {
  const caminho = `${pasta}/${id.replace(/[^A-Za-z0-9_-]/g, '')}.txt`

  return $.fs.write(caminho, texto).then(
    () => caminho,
    () => null,
  )
}

/** A conversa sem os blocos marcados. O resto volta exatamente como estava. */
export async function limpar($: EngineInterface, mensagens: readonly SessionMessage[]) {
  const estado = await read($, areia)
  const { blocos } = listarBlocos(mensagens)
  const saem = new Map(blocos.filter(bloco => vaiSair(estado, bloco)).map(bloco => [bloco.id, bloco]))
  // Uma linha que traz junto algo que fica não é desmontada: remontá-la poderia perder parte do que fica.
  for (const { toolResults = [] } of mensagens) {
    if (toolResults.some(r => !saem.has(r.tool_use_id))) for (const r of toolResults) saem.delete(r.tool_use_id)
  }
  if (saem.size === 0) return null

  // Só sai o que foi guardado; de uma imagem não há texto para guardar, e ela sai mesmo assim.
  const pasta = await pastaDaAreia($).catch(() => null)
  const ondeEsta = new Map<string, string>()
  for (const r of mensagens.flatMap(m => m.toolResults ?? [])) {
    if (!saem.has(r.tool_use_id) || r.text === '') continue
    const caminho = pasta === null ? null : await guardar($, pasta, r.tool_use_id, r.text)
    if (caminho === null) saem.delete(r.tool_use_id)
    else ondeEsta.set(r.tool_use_id, caminho)
  }
  if (saem.size === 0) return null

  const novas = mensagens.map((m): SessionMessage => {
    const resultados = m.toolResults ?? []
    if (resultados.length === 0 || !resultados.every(r => saem.has(r.tool_use_id))) return m

    return {
      role: m.role,
      text: m.text,
      toolUses: m.toolUses,
      toolResults: resultados.map(r => {
        const caminho = ondeEsta.get(r.tool_use_id)
        const onde = caminho === undefined ? '' : ` Se precisar de novo, leia ${caminho}`

        return { tool_use_id: r.tool_use_id, isError: r.isError, text: `${MARCA} a pedido da pessoa, para poupar espaço: ${saem.get(r.tool_use_id)?.frase ?? ''}.${onde}]` }
      }),
    }
  })

  const tokens = [...saem.values()].reduce((soma, bloco) => soma + bloco.tokens, 0)
  await update($, areia, atual => ({ ...atual, blocos: atual.blocos.filter(({ id }) => !saem.has(id)), limpeza: { quantos: saem.size, tokens } }))

  return { mensagens: novas, quantos: saem.size, tokens }
}
