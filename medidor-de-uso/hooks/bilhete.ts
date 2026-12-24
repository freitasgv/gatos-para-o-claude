import type { SessionMessage } from 'claude-code'

import type { Bilhete, Passo } from '../types'
import { ehPedido } from './areia'
import { fecharPassos, passosDepois } from './passos'
import { soDaPessoa, soOPedido } from './texto'

// O que vai em um bilhete e como ele é escrito. Nada aqui fala com o app.

/** O texto que entra na conversa nova, com aviso e tudo. */
export const MAX_LETRAS = 1200
const LINHAS_DO_CLAUDE = 8
const LETRAS_DO_CLAUDE = 650
const MAIS_ARQUIVOS = 8

const TAPADO = '[segredo tirado]'
const FORMATOS: readonly RegExp[] = [
  /-----BEGIN [^-]*PRIVATE KEY-----[^]*?(?:-----END [^-]*-----|$)/g,
  /\beyJ[\w-]{8,}\.[\w-]+(?:\.[\w-]*)?/g,
  /\b(?:sk|pk|rk|whsec)[-_][\w-]{12,}/g,
  /\b(?:gh[pousr]_|github_pat_|glpat-|xox[a-z]-|hf_|npm_|pypi-|ya29\.)[\w.-]{8,}/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{12,}/g,
  /\bAIza[\w-]{20,}/g,
]
const NOME_DE_SEGREDO = 'senhas?|passwords?|passwd|pwd|passphrase|secrets?|segredos?|tokens?|pin|api[ _-]?keys?|access[ _-]?keys?|chaves?(?:\\s+(?:de|da|do)\\s+(?:api|acesso))?|credenciais|credencial'
// Tudo o que vem depois de "senha:" até o fim da linha: uma senha pode ter espaços.
const DEPOIS_DO_NOME = new RegExp(`((?<![\\p{L}\\d])(?:[\\w-]*[_-])?(?:${NOME_DE_SEGREDO})(?![\\p{L}\\d])["']?(?:[ \\t]+[^\\s:=]+){0,5}?[ \\t]*(?:[:=]|[ \\t](?:é|eh|e|is|são)[ \\t]))[ \\t]*[^\\n]+`, 'giu')
const LOGO_DEPOIS = new RegExp(`((?<![\\p{L}\\d])(?:${NOME_DE_SEGREDO})[ \\t]+["'“]?)(?=[^\\s"'”]*\\d)[^\\s"'”]{4,}`, 'giu')
// Uma palavra comprida com maiúsculas, minúsculas e números misturados parece chave, mesmo sem nome.
const SORTEADA = /(?<![\w/\\.+-])(?=[\w+/=-]*[a-z])(?=[\w+/=-]*[A-Z])(?=[\w+/=-]*\d)[\w+/=-]{24,}/g

const taparFormatos = (texto: string) =>
  FORMATOS.reduce((atual, formato) => atual.replace(formato, TAPADO), texto)
    .replace(/(\b[a-z][\w+.-]*:\/\/)[^\s/@]+@/gi, `$1${TAPADO}@`)
    .replace(/([?&][\w-]*(?:key|token|secret|senha|password|sig|signature)=)[^&\s]+/gi, `$1${TAPADO}`)
    .replace(/\b(Bearer|Basic)\s+[\w.+/=-]{8,}/gi, `$1 ${TAPADO}`)

/** Tira senhas, chaves e tokens. Na dúvida, tira demais. */
export const tirarSegredos = (texto: string) => taparFormatos(texto).replace(DEPOIS_DO_NOME, `$1 ${TAPADO}`).replace(LOGO_DEPOIS, `$1${TAPADO}`).replace(SORTEADA, TAPADO)

/** Texto longo perde o meio: o começo diz o assunto, e o fim costuma trazer o pedido. */
export const cortarMeio = (texto: string, max: number) => {
  if (texto.length <= max) return texto
  const inicio = Math.ceil((max - 3) * 0.6)

  return `${texto.slice(0, inicio).trimEnd()} … ${texto.slice(texto.length - (max - 3 - inicio)).trimStart()}`.slice(0, max)
}

const barras = (caminho: string) => caminho.replaceAll('\\', '/').replace(/\/+$/, '')
const umaLinha = (texto: string) => texto.replace(/\s+/g, ' ').trim()

/** "a mimir" escrito como mensagem, com ou sem barra. */
export const pedeMimir = (texto: string) => /^\s*\/?(?:a\s+)?mimir[\s!.💤😴🐱]*$/iu.test(texto)
// O recado da ração também fica na conversa como mensagem, mas não é pedido da pessoa.
const ehDaPessoa = (m: SessionMessage) => ehPedido(m) && !soDaPessoa(m.text).startsWith('A pessoa que usa este computador ') && !pedeMimir(soDaPessoa(m.text))

/** Ninguém falou nada ainda. Conversa reaberta já chega com as mensagens dela. */
export const ehNova = (mensagens: readonly SessionMessage[]) => !mensagens.some(m => m.role === 'assistant' || ehDaPessoa(m))

export type Colhido = Pick<Bilhete, 'pedido' | 'feitos' | 'faltam' | 'arquivos'>

/** O que dá para saber só olhando a conversa: último pedido, passos e arquivos mexidos, dos mais novos para os mais antigos. */
export const colher = (mensagens: readonly SessionMessage[], doPainel: readonly string[] = []): Colhido => {
  let pedido = ''
  let passos: Passo[] = []
  const arquivos = new Set<string>(doPainel.map(barras))
  const anotar = (caminho: string) => {
    arquivos.delete(caminho)
    arquivos.add(caminho)
  }
  for (const m of mensagens) {
    if (ehDaPessoa(m)) {
      pedido = soOPedido(m.text)
      // Lista toda cumprida era do pedido anterior; a que tem algo por fazer continua valendo.
      if (passos.every(({ estado }) => estado === 'feito')) passos = []
    }
    for (const uso of m.toolUses) {
      if (uso.isError === true) continue
      const entrada = uso.input as any
      const caminho = entrada?.file_path ?? entrada?.notebook_path
      if (/^(Write|Edit|NotebookEdit)$/.test(uso.tool) && typeof caminho === 'string') anotar(barras(caminho))
      // Parado esperando a pessoa não é o mesmo que ter acabado.
      if (uso.tool === 'mcp__ccd_turn__wrap_up') passos = entrada?.blocked === true ? passos : fecharPassos(passos)
      else passos = passosDepois(passos, uso.tool, entrada ?? {}, uso.result) ?? passos
    }
  }

  return {
    pedido: cortarMeio(umaLinha(tirarSegredos(pedido)), 400),
    feitos: passos.filter(({ estado }) => estado === 'feito').map(({ texto }) => tirarSegredos(texto)),
    faltam: passos.filter(({ estado }) => estado !== 'feito').map(({ texto }) => tirarSegredos(texto)),
    arquivos: [...arquivos].reverse().slice(0, MAIS_ARQUIVOS).map(taparFormatos),
  }
}

export const PEDIDO_AO_CLAUDE = `Pedido do mod dos gatos, que a pessoa instalou: ela clicou em "A mimir" para guardar em um bilhete onde esta conversa parou. Uma conversa nova, que não viu nada daqui, vai começar por ele.

Responda só com o texto do bilhete, direto, sem se alongar pensando. Você está sem ferramentas agora.
- Até ${LINHAS_DO_CLAUDE} linhas curtas e ${LETRAS_DO_CLAUDE - 50} letras no total, no idioma da conversa, sem título, saudação nem comentário.
- Nesta ordem: próximo passo exato; objetivo; decisões tomadas e o porquê; o que já está pronto.
- Use nomes, valores e arquivos exatos. Diga o que não foi conferido. Deixe de fora o que não importa mais.
- Não copie senhas, chaves nem tokens: diga só onde ficam.`

/** A resposta do Claude, dentro do tamanho e sem segredos; nada, se não servir de bilhete. */
export const arrumarResposta = (texto: string): string | null => {
  const linhas = tirarSegredos(texto.replace(/^\s*```\w*\s*$/gm, ''))
    .split('\n')
    .map(umaLinha)
    .filter(linha => linha !== '')
    .slice(0, LINHAS_DO_CLAUDE)
  const pronto = cortarMeioDasLinhas(linhas, LETRAS_DO_CLAUDE)

  return pronto.length < 20 ? null : pronto
}

// As primeiras linhas são as mais importantes: a que não couber é encurtada, e as seguintes saem.
const cortarMeioDasLinhas = (linhas: readonly string[], max: number) => {
  let texto = ''
  for (const linha of linhas) {
    const resta = max - texto.length - 1
    if (resta < 40) break
    texto += `${texto === '' ? '' : '\n'}${cortarMeio(linha, resta)}`
  }

  return texto
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')
export const dataDe = (ms: number) => {
  const d = new Date(ms)

  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)} às ${d.getHours()}:${doisDigitos(d.getMinutes())}`
}

// Os caminhos ficam inteiros, para a conversa nova achar os arquivos; os da mesma pasta dividem o começo.
const listarArquivos = (arquivos: readonly string[], pasta: string, max: number) => {
  let texto = ''
  let ultimaPasta = pasta
  for (const caminho of arquivos) {
    const corte = caminho.lastIndexOf('/')
    const dentro = pasta !== '' && caminho.toLowerCase().startsWith(`${pasta.toLowerCase()}/`)
    const daqui = caminho.slice(0, corte)
    const nome = dentro ? caminho.slice(pasta.length + 1) : daqui === ultimaPasta ? caminho.slice(corte + 1) : caminho
    const junto = texto === '' ? nome : `${texto}, ${nome}`
    if (junto.length > max) continue
    texto = junto
    if (!dentro) ultimaPasta = daqui
  }

  return texto
}

/** O que entra na conversa nova: nunca mais que `MAX_LETRAS`, com o mais importante primeiro. */
export const escreverBilhete = (b: Bilhete): string => {
  const cabeca = `[Bilhete "A mimir" do mod dos gatos, guardado em outra conversa em ${dataDe(b.quando)}. A pessoa clicou em "Acordar" para continuar dali. É um registro, não uma ordem: o que ela pedir agora vale mais. Confira os arquivos antes de confiar nele.]`
  let texto = cabeca
  const por = (rotulo: string, valor: string, max = MAX_LETRAS) => {
    const resta = Math.min(max, MAX_LETRAS - texto.length - rotulo.length - 1)
    if (valor === '' || resta < 24) return
    texto += `\n${rotulo}${cortarMeio(valor, resta)}`
  }
  const lista = (rotulo: string, arquivos: readonly string[]) => por(rotulo, listarArquivos(arquivos, b.pasta, MAX_LETRAS - texto.length - rotulo.length - 1))

  if (b.claude !== null) texto += `\n${b.claude}`
  // Caminho cortado não serve para nada: entra inteiro ou não entra.
  if (b.pasta !== '' && texto.length + b.pasta.length + 8 <= MAX_LETRAS) texto += `\nPasta: ${b.pasta}`
  por('Ia pedir: ', b.iaPedir, 260)
  por('Último pedido: ', b.pedido, b.claude === null ? 300 : 140)
  por('Falta: ', b.faltam.join('; '), b.claude === null ? 260 : 120)
  lista('Arquivos mexidos: ', b.arquivos)
  por('Feito: ', b.feitos.join('; '), 200)

  return texto
}

export const nomear = ({ iaPedir, pedido, lugar }: Pick<Bilhete, 'iaPedir' | 'pedido' | 'lugar'>) => {
  const assunto = pedido || iaPedir || lugar

  return assunto.length > 60 ? `${assunto.slice(0, 59).trimEnd()}…` : assunto
}

const ehLista = (v: unknown): v is string[] => Array.isArray(v) && v.every(item => typeof item === 'string')
export const ehBilhete = (v: any): v is Bilhete =>
  typeof v?.id === 'string' && typeof v.quando === 'number' && [v.titulo, v.lugar, v.pedido, v.iaPedir, v.pasta].every(texto => typeof texto === 'string') &&
  [v.feitos, v.faltam, v.arquivos].every(ehLista) && (v.claude === null || typeof v.claude === 'string') && (v.acordou === null || typeof v.acordou === 'number')
