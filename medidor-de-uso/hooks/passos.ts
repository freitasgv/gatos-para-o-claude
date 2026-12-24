import type { Passo } from '../types'

// Contas sobre a lista de passos e frases sobre a ferramenta em uso. Nada aqui fala com o app.

const ESTADOS: Record<string, Passo['estado']> = { completed: 'feito', in_progress: 'agora', pending: 'depois' }
const curto = (texto: unknown, max: number) => {
  const limpo = typeof texto === 'string' ? texto.replace(/\s+/g, ' ').trim() : ''

  return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo
}
const lista = (v: unknown): any[] => (Array.isArray(v) ? v : [])

const deItens = (itens: unknown): Passo[] =>
  lista(itens).flatMap(item => {
    const texto = curto(item?.content, 120)

    return texto === '' ? [] : [{ texto, estado: ESTADOS[item.status] ?? 'depois' }]
  })

const avancar = (passos: readonly Passo[]): Passo[] => {
  const atual = passos.findIndex(({ estado }) => estado === 'agora')
  const proximo = passos.findIndex(({ estado }, i) => estado === 'depois' && i > atual)

  return passos.map((passo, i) => (i === atual ? { ...passo, estado: 'feito' } : i === proximo ? { ...passo, estado: 'agora' } : passo))
}

export const fecharPassos = (passos: readonly Passo[]): Passo[] => passos.map(passo => ({ ...passo, estado: 'feito' }))

/** Os passos depois desta ferramenta, ou nada se ela não mexe na lista. */
export const passosDepois = (passos: readonly Passo[], ferramenta: string, e: any, resultado: any): Passo[] | undefined => {
  if (ferramenta === 'mcp__ccd_turn__update_plan') {
    if (e.items !== undefined) return deItens(e.items)
    if (e.advance === true) return avancar(passos)
    const feitos = lista(e.done)

    return passos.map((passo, i): Passo => {
      if (feitos.includes(i + 1)) return { ...passo, estado: 'feito' }
      if (e.start === i + 1) return { ...passo, estado: 'agora' }
      return e.start !== undefined && passo.estado === 'agora' ? { ...passo, estado: 'depois' } : passo
    })
  }
  if (ferramenta === 'mcp__ccd_turn__wrap_up') return fecharPassos(passos)
  if (ferramenta === 'TodoWrite') return deItens(e.todos)
  if (ferramenta === 'TaskCreate') {
    const id = resultado?.task?.id
    const texto = curto(e.subject, 120)

    return typeof id !== 'string' || texto === '' ? undefined : [...passos, { id, texto, estado: 'depois' }]
  }
  if (ferramenta === 'TaskUpdate' && passos.some(({ id }) => id !== undefined && id === e.taskId)) {
    if (e.status === 'deleted') return passos.filter(({ id }) => id !== e.taskId)

    return passos.map(passo => (passo.id === e.taskId ? { ...passo, texto: curto(e.subject, 120) || passo.texto, estado: ESTADOS[e.status] ?? passo.estado } : passo))
  }
  return undefined
}

export const contarPassos = (passos: readonly Passo[]) => ({ feitos: passos.filter(({ estado }) => estado === 'feito').length, total: passos.length })
export const porcento = ({ feitos, total }: { feitos: number; total: number }) => (total === 0 ? null : Math.round((feitos / total) * 100))

const arquivo = (caminho: unknown) => (typeof caminho === 'string' ? (caminho.split(/[\\/]/).filter(Boolean).pop() ?? '') : '')
const site = (url: unknown) => (typeof url === 'string' ? (/^https?:\/\/([^/]+)/.exec(url)?.[1] ?? '') : '')
const com = (frase: string, detalhe: string) => (detalhe === '' ? frase : `${frase} ${detalhe}`)

/** O que a ferramenta está fazendo, em uma frase curta. */
export const descrever = (ferramenta: string, e: any): string => {
  switch (ferramenta) {
    case 'Read':
      return com('Lendo', arquivo(e.file_path) || 'um arquivo')
    case 'Write':
      return com('Escrevendo', arquivo(e.file_path) || 'um arquivo')
    case 'Edit':
    case 'NotebookEdit':
      return com('Editando', arquivo(e.file_path ?? e.notebook_path) || 'um arquivo')
    case 'Glob':
    case 'Grep':
      return com('Procurando', curto(e.pattern, 50) === '' ? 'nos arquivos' : `“${curto(e.pattern, 50)}”`)
    case 'Bash':
    case 'PowerShell':
      return curto(e.description, 110) || 'Rodando um comando'
    case 'WebSearch':
      return com('Pesquisando', curto(e.query, 70) === '' ? 'na internet' : `“${curto(e.query, 70)}”`)
    case 'WebFetch':
      return com('Lendo', site(e.url) || 'uma página')
    case 'Agent':
      return com('Chamando um agente:', curto(e.description, 80) || 'nova tarefa')
    case 'Skill':
      return com('Usando a skill', curto(e.skill, 50))
    case 'AskUserQuestion':
      return 'Esperando a sua resposta'
  }
  const [, servidor, nome] = /^mcp__(.+?)__(.+)$/.exec(ferramenta) ?? []
  if (servidor === undefined) return `Usando ${ferramenta}`
  if (/browser|chrome/i.test(servidor)) return 'Usando o navegador'

  return `Usando ${curto((nome ?? servidor).replace(/[_-]+/g, ' '), 50)}`
}

/** Ferramentas de organização: mexem na lista, mas não são "o que ele está fazendo". */
export const ehBastidor = (ferramenta: string) => /^(mcp__ccd_turn__|TodoWrite$|Task(Create|Update|List|Get)$|ToolSearch$)/.test(ferramenta)
export const resumirTitulo = (texto: string) => curto(texto.split('\n').find(linha => linha.trim() !== '') ?? '', 110)
