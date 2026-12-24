import type { Arquivo, Escrita } from '../types'

// Lê o código enquanto ele chega e guarda o que mudou em cada arquivo. Nada aqui fala com o app.

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '"': '"', '\\': '\\', '/': '/' }

/** Junta os pedaços de um objeto JSON que ainda está chegando e dá os textos do primeiro nível, mesmo pela metade. */
export const novoLeitor = () => {
  const campos: Record<string, string> = {}
  let fundo = 0
  let emTexto = false
  let escape: string | null = null
  let ehChave = false
  let chave = ''
  let nome = ''

  const guardar = (parte: string) => {
    if (fundo !== 1 || parte === '') return
    if (ehChave) nome += parte
    else campos[chave] = (campos[chave] ?? '') + parte
  }

  const receber = (json: string) => {
    let i = 0
    while (i < json.length) {
      const letra = json[i] ?? ''
      if (escape !== null) {
        // Um escape pode vir cortado entre dois pedaços.
        escape += letra
        i++
        if (escape[0] !== 'u') guardar(ESCAPES[escape] ?? escape)
        else if (escape.length < 5) continue
        else guardar(String.fromCharCode(parseInt(escape.slice(1), 16) || 0xfffd))
        escape = null
        continue
      }
      if (emTexto) {
        const resto = json.slice(i)
        const corte = resto.search(/["\\]/)
        guardar(corte === -1 ? resto : resto.slice(0, corte))
        if (corte === -1) return
        i += corte + 1
        if (resto[corte] === '\\') escape = ''
        else {
          emTexto = false
          if (ehChave) chave = nome
        }
        continue
      }
      i++
      if (letra === '"') {
        emTexto = true
        if (fundo === 1 && ehChave) nome = ''
        else if (fundo === 1) campos[chave] = ''
      } else if (letra === '{' || letra === '[') {
        fundo++
        ehChave = fundo === 1
      } else if (letra === '}' || letra === ']') fundo--
      else if (fundo === 1 && letra === ':') ehChave = false
      else if (fundo === 1 && letra === ',') ehChave = true
    }
  }

  return { campos, receber }
}

const LINHAS_AO_VIVO = 16
const LINHAS_DE_MUDANCA = 80
const MAIS_ARQUIVOS = 40
const LETRAS_POR_LINHA = 400

// O quadro de código do app só aceita texto, tabulação e quebra de linha.
const limpo = (texto: string) => texto.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, '')
const curta = (linha: string) => (linha.length > LETRAS_POR_LINHA ? `${linha.slice(0, LETRAS_POR_LINHA)}…` : linha)

const ONDE: Record<string, string> = { Write: 'content', Edit: 'new_string', NotebookEdit: 'new_source', Bash: 'command', PowerShell: 'command' }
export const ehEscrita = (ferramenta: string) => ferramenta in ONDE

/** O pedaço que aparece no painel: as últimas linhas, como quem olha por cima do ombro. */
export const fotografar = (id: string, ferramenta: string, campos: Record<string, string>): Escrita => {
  const texto = limpo(campos[ONDE[ferramenta] ?? ''] ?? '')
  const linhas = texto === '' ? [] : texto.split('\n')
  const visiveis = linhas.slice(-LINHAS_AO_VIVO)

  return {
    id,
    tipo: ferramenta === 'Write' ? 'arquivo' : ferramenta === 'Bash' || ferramenta === 'PowerShell' ? 'comando' : 'edicao',
    caminho: campos.file_path ?? campos.notebook_path ?? '',
    descricao: limpo(campos.description ?? '').slice(0, 120),
    codigo: visiveis.map(curta).join('\n'),
    linhas: linhas.length,
    primeira: linhas.length - visiveis.length + 1,
  }
}

type Trecho = { oldStart: number; oldLines: number; newStart: number; newLines: number; lines: string[] }
const ehTrecho = (t: any): t is Trecho => Array.isArray(t?.lines) && t.lines.every((l: unknown) => typeof l === 'string') && typeof t.oldStart === 'number' && typeof t.newStart === 'number'

/** Os trechos mudados no formato que o app pinta de verde e vermelho. Corta em linha inteira, com a conta certa. */
export const montarDiff = (trechos: readonly unknown[]): { diff: string; mais: number; menos: number; faltou: number } => {
  let sobra = LINHAS_DE_MUDANCA
  let mais = 0
  let menos = 0
  let faltou = 0
  const partes: string[] = []
  for (const trecho of trechos.filter(ehTrecho)) {
    const linhas = trecho.lines.filter(linha => /^[ +-]/.test(linha)).map(linha => curta(limpo(linha).replaceAll('\n', ' ')))
    mais += linhas.filter(linha => linha.startsWith('+')).length
    menos += linhas.filter(linha => linha.startsWith('-')).length
    const cabem = linhas.slice(0, Math.max(0, sobra))
    faltou += linhas.length - cabem.length
    sobra -= cabem.length
    if (cabem.length === 0) continue
    const antes = cabem.filter(linha => !linha.startsWith('+')).length
    const depois = cabem.filter(linha => !linha.startsWith('-')).length
    partes.push(`@@ -${trecho.oldStart},${antes} +${trecho.newStart},${depois} @@`, ...cabem)
  }

  return { diff: partes.join('\n'), mais, menos, faltou }
}

const chaveDe = (caminho: string) => caminho.replaceAll('\\', '/').toLowerCase()

/** A lista de arquivos depois desta ferramenta, ou nada se ela não mexeu em arquivo (ou se deu errado). */
export const arquivosDepois = (arquivos: readonly Arquivo[], ferramenta: string, entrada: any, resultado: any): Arquivo[] | undefined => {
  const caminho = entrada?.file_path ?? entrada?.notebook_path
  if (typeof caminho !== 'string' || caminho === '' || typeof resultado !== 'object' || resultado === null) return undefined
  const leu = ferramenta === 'Read'
  if (!leu && !/^(Edit|Write|NotebookEdit)$/.test(ferramenta)) return undefined
  // Uma mudança que ficou esperando revisão ainda não está no arquivo.
  if (resultado.staged === true || (typeof resultado.error === 'string' && resultado.error !== '')) return undefined

  const antes = arquivos.find(arquivo => chaveDe(arquivo.caminho) === chaveDe(caminho)) ?? { caminho, lido: false, novo: false, mais: 0, menos: 0, diff: '', faltou: 0 }
  const outros = arquivos.filter(arquivo => chaveDe(arquivo.caminho) !== chaveDe(caminho))
  const colocar = (arquivo: Arquivo) => [arquivo, ...outros].slice(0, MAIS_ARQUIVOS)
  if (leu) return colocar({ ...antes, lido: true })

  const novo = ferramenta === 'Write' && resultado.type === 'create'
  const linhasNovas = novo ? limpo(String(entrada.content ?? '')).replace(/\n$/, '').split('\n') : []
  const trechos = novo ? [{ oldStart: 0, oldLines: 0, newStart: 1, newLines: linhasNovas.length, lines: linhasNovas.map(linha => `+${linha}`) }] : resultado.structuredPatch
  const { diff, mais, menos, faltou } = montarDiff(Array.isArray(trechos) ? trechos : [])

  return colocar({ ...antes, novo: antes.novo || novo, mais: antes.mais + mais, menos: antes.menos + menos, diff: diff === '' ? antes.diff : diff, faltou: diff === '' ? antes.faltou : faltou })
}

export const nomeDe = (caminho: string) => caminho.split(/[\\/]/).filter(Boolean).pop() ?? caminho

/** Uma arvorezinha: os arquivos por pasta, contada a partir da pasta do projeto. */
export const porPasta = (arquivos: readonly Arquivo[], raiz: string): { pasta: string; arquivos: Arquivo[] }[] => {
  const base = `${raiz.replaceAll('\\', '/').replace(/\/+$/, '')}/`
  const pastas = new Map<string, Arquivo[]>()
  for (const arquivo of arquivos) {
    const caminho = arquivo.caminho.replaceAll('\\', '/')
    const dentro = base !== '/' && caminho.toLowerCase().startsWith(base.toLowerCase())
    const partes = (dentro ? caminho.slice(base.length) : caminho).split('/').filter(Boolean).slice(0, -1)
    const pasta = dentro ? partes.join('/') : `…/${partes.slice(-2).join('/')}`
    pastas.set(pasta, [...(pastas.get(pasta) ?? []), arquivo])
  }

  return [...pastas].map(([pasta, lista]) => ({ pasta, arquivos: lista }))
}
