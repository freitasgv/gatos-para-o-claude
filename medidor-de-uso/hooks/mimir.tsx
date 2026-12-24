import { atom, read, update } from 'claude-code'
import type { EngineInterface, PromptSubmitInput, RenderInput } from 'claude-code'

import type { Bilhete, Mimir } from '../types'
import { lerAoVivo } from './aovivo'
import { arrumarResposta, colher, dataDe, ehBilhete, ehNova, escreverBilhete, nomear, PEDIDO_AO_CLAUDE, tirarSegredos } from './bilhete'
import { salvarDepois } from './caixa'
import { ALTURA, LARGURA, pintinhoDormindo } from './gatos'
import { GRANDE, inteiro, juntar, ler, lembrar, medirCalor, MINUTO_MS, situar } from './limites'
import { abrirPainel, painelNaTela } from './painel'
import { lerTarefa, QUASE_NO_FIM } from './racao'
import { liberar, marcarDesenhado, segurar, TELA_CHEGANDO_MS } from './segurar'
import { soDaPessoa, veioDeOutra } from './texto'

export const PAINEL_MIMIR = 'mimir'
// Tamanho absoluto: a janela é de 1 milhão, e a porcentagem ainda parece pequena.
export const PESADA = 200_000
const BILHETE = 'bilhete:'
const CONVIDEI = 'convite:'
const MAIS_BILHETES = 10
const DIA_MS = 24 * 60 * MINUTO_MS
const GUARDA_POR_MS = 30 * DIA_MS
const LEMBRA_CONVITE_MS = 60 * DIA_MS
// Oferta que passou menos que isto na tela não deu tempo de ler.
const DEU_PARA_LER_MS = 5 * 1000

const NADA: Mimir = { conversa: '', fase: 'nada', aviso: '', oferta: null, segurando: null, acordar: null, guardados: [] }
const mimir = atom({ plugin: 'medidor-de-uso', key: 'mimir' } as const, NADA, { shape: 'mimir-2' })

// Qual oferta já apareceu nesta conversa, e desde quando.
let vista: { id: string; em: number } | null = null
// Só a primeira mensagem espera; as seguintes nunca.
let passouAPrimeira = false

const nada = () => undefined

async function mudar($: EngineInterface, como: Partial<Mimir>) {
  await update($, mimir, atual => ({ ...atual, ...como }))
}

/** Os bilhetes guardados, do mais novo para o mais antigo; os vencidos vão embora. */
async function listar($: EngineInterface): Promise<Bilhete[]> {
  const agora = await $.clock.now()
  const achados: Bilhete[] = []
  for (const chave of (await $.store.keys()).filter(nome => nome.startsWith(BILHETE))) {
    const v = await $.store.get(chave)
    if (ehBilhete(v) && agora - v.quando <= GUARDA_POR_MS) achados.push(v)
    else await $.store.delete(chave)
  }
  achados.sort((a, b) => b.quando - a.quando)
  for (const velho of achados.slice(MAIS_BILHETES)) await $.store.delete(BILHETE + velho.id)

  return achados.slice(0, MAIS_BILHETES)
}

// O mais recente que ainda dorme.
const escolherOferta = (guardados: readonly Bilhete[], conversa: string): Mimir['oferta'] => {
  const dormindo = guardados.find(({ id, acordou }) => id !== conversa && acordou === null)

  return dormindo === undefined ? null : { id: dormindo.id, titulo: dormindo.titulo, quando: dormindo.quando }
}

/** Ao abrir ou limpar uma conversa: se ela é nova, oferece o bilhete mais recente que ainda dorme. */
export async function comecarMimir($: EngineInterface) {
  const conversa = await $.session.id()
  const guardados = await listar($)
  const oferta = ehNova(await $.session.messages()) ? escolherOferta(guardados, conversa) : null
  vista = null
  passouAPrimeira = false
  await update($, mimir, atual => ({
    ...NADA,
    conversa,
    guardados,
    oferta,
    // Um mod atualizado no meio da conversa não desfaz o clique em Acordar.
    acordar: atual.conversa === conversa ? atual.acordar : null,
  }))
  const agora = await $.clock.now()
  for (const chave of (await $.store.keys()).filter(nome => nome.startsWith(CONVIDEI))) {
    const v = await $.store.get(chave)
    if (typeof v !== 'number' || agora - v > LEMBRA_CONVITE_MS) await $.store.delete(chave)
  }
}

/** A pessoa mandou mensagem: convite e oferta não insistem. Quem está guardando termina o que começou. */
export async function mensagemNova($: EngineInterface) {
  await update($, mimir, (atual): Mimir => ({ ...atual, oferta: null, fase: atual.fase === 'completando' || atual.fase === 'espera' ? atual.fase : 'nada' }))
}

/**
 * No app, a conversa nova só ganha tela com a primeira mensagem, e a oferta chegaria tarde demais. Então a mensagem espera
 * por ela aqui. Devolve `true` quando ninguém respondeu, para nenhum outro gato segurar a mesma mensagem de novo.
 */
export async function oferecerNaPrimeira($: EngineInterface, e: Pick<PromptSubmitInput, 'text' | 'turnId'>, sinal: AbortSignal): Promise<boolean> {
  if (passouAPrimeira || e.turnId !== undefined) return false
  passouAPrimeira = true
  if (veioDeOutra(e.text) || (await read($, mimir)).acordar !== null || !ehNova(await $.session.messages())) return false
  // O app deixa a conversa nova aberta por trás antes de a pessoa escrever: o bilhete pode ter sido guardado depois disso.
  const oferta = escolherOferta(await listar($), await $.session.id())
  const desde = await $.clock.now()
  if (oferta === null || (vista?.id === oferta.id && desde - vista.em >= DEU_PARA_LER_MS)) return false

  let clique: { valor: string | null } | null = null
  try {
    clique = await segurar<string | null>($, desde, sinal, () => mudar($, { oferta, segurando: desde }), TELA_CHEGANDO_MS)
  } finally {
    // O que os cliques gravaram durante a espera não se vê daqui: a lista é lida de novo.
    await mudar($, { oferta: null, segurando: null, acordar: clique?.valor ?? null, guardados: await listar($) })
  }
  if (clique === null && sinal.aborted) {
    // A mensagem não entrou: a próxima ainda é a primeira.
    passouAPrimeira = false
    salvarDepois($, soDaPessoa(e.text))
  }

  return clique === null
}

async function tamanhoDaConversa($: EngineInterface) {
  const { context, promptCache } = await $.session.usage()

  return context.tokens ?? promptCache?.recacheTokens ?? 0
}

/** Conversa pesada, ou grande e esfriando: oferece o bilhete, uma vez só na vida da conversa. */
export async function convidar($: EngineInterface, trabalhando: boolean) {
  if (trabalhando) return
  const { fase, oferta, acordar } = await read($, mimir)
  if (fase !== 'nada' || oferta !== null || acordar !== null) return
  // Sem cache do app não houve resposta desde que a conversa abriu: reaberta e parada, ninguém pergunta nada.
  const { promptCache } = await $.session.usage()
  if (promptCache === undefined) return
  const tokens = await tamanhoDaConversa($)
  const esfriando = medirCalor(promptCache, await $.clock.now())?.esfriando === true
  if (tokens < PESADA && !(esfriando && tokens >= GRANDE)) return

  const chave = CONVIDEI + (await $.session.id())
  if ((await $.store.get(chave)) !== undefined) return
  await $.store.set(chave, await $.clock.now())
  const aviso = tokens >= PESADA ? `A conversa passou de ${Math.floor(tokens / 1000)} mil tokens.` : 'A conversa é grande e está esfriando.'
  await mudar($, { fase: 'convite', aviso })
  if (await painelNaTela($)) $.ui.toast(`Pintinho: ${aviso} Se quiser guardar onde você parou, clique em "A mimir" no Pspsps.`, { timeoutMs: 12_000 })
}

/** Por que o Claude não vai completar o bilhete; nada, quando ele pode. */
async function porQueNao($: EngineInterface): Promise<string | null> {
  const agora = await $.clock.now()
  const { promptCache, rateLimits } = await $.session.usage()
  const calor = medirCalor(promptCache, agora)
  if (calor === null || calor.restam === 0) return 'a conversa já esfriou'
  const curto = situar(juntar(ler(rateLimits, agora), await lembrar($)), agora).find(({ kind }) => kind === 'five_hour')
  if (curto !== undefined && !curto.renovado && curto.usado >= QUASE_NO_FIM) return `só faltam ${100 - inteiro(curto.usado)}% do limite de 5 h`

  return null
}

/** Grava e lê de volta. Só devolve o bilhete se o que ficou guardado é igual ao que se quis guardar. */
async function gravar($: EngineInterface, bilhete: Bilhete): Promise<Bilhete | null> {
  try {
    await $.store.set(BILHETE + bilhete.id, bilhete)
    const lido = await $.store.get(BILHETE + bilhete.id)

    return ehBilhete(lido) && escreverBilhete(lido) === escreverBilhete(bilhete) ? lido : null
  } catch {
    return null
  }
}

async function juntarBilhete($: EngineInterface, iaPedir: string): Promise<Bilhete> {
  const id = await $.session.id()
  const pasta = (await $.session.root()).replaceAll('\\', '/').replace(/\/+$/, '')
  const nome = pasta.split('/').pop() ?? ''
  const { arquivos } = await lerAoVivo($)
  const colhido = colher(await $.session.messages(), arquivos.filter(({ novo, mais, menos }) => novo || mais + menos > 0).map(({ caminho }) => caminho).reverse())
  const base = { ...colhido, iaPedir: tirarSegredos(soDaPessoa(iaPedir)).replace(/\s+/g, ' ').trim().slice(0, 400), lugar: nome === '' || /^scratch-\d{4}/.test(nome) ? 'Conversa sem pasta' : nome }

  return { id, quando: await $.clock.now(), titulo: nomear(base), ...base, pasta, claude: null, acordou: null }
}

/** A parte grátis: junta o que o mod já sabe, sem pedir nada ao Claude. */
export async function guardarBasico($: EngineInterface, iaPedir = ''): Promise<Bilhete | null> {
  const guardado = await juntarBilhete($, iaPedir).then(
    bilhete => gravar($, bilhete),
    () => null,
  )
  if (guardado !== null) await mudar($, { guardados: await listar($) }).catch(nada)

  return guardado
}

const FALHOU = 'Não consegui guardar o bilhete. A conversa continua aqui, inteira.'
const COMO_ACORDAR = 'Em uma conversa nova, clique em Acordar.'

async function guardarGratis($: EngineInterface, motivo: string | null) {
  const guardado = await guardarBasico($)
  await mudar($, guardado === null ? { fase: 'falhou', aviso: FALHOU } : { fase: 'guardado', aviso: `Guardado, sem gastar nada${motivo === null ? '' : ` (${motivo})`}. ${COMO_ACORDAR}` })

  return guardado !== null
}

/** Primeiro grava a parte grátis; depois o Claude completa, em uma pergunta à parte que não entra na conversa. */
async function guardarCompleto($: EngineInterface) {
  // A conversa pode ter esfriado com o cartão na tela.
  const motivo = await porQueNao($)
  if (motivo !== null) return guardarGratis($, motivo)
  const basico = await guardarBasico($)
  if (basico === null) return mudar($, { fase: 'falhou', aviso: FALHOU })
  await mudar($, { fase: 'completando', aviso: 'O básico já está guardado. O Claude está completando o bilhete…' })
  const resposta = await $.model.fork({ prompt: PEDIDO_AO_CLAUDE }).catch(() => null)
  const claude = resposta?.isAnswered === true ? arrumarResposta(resposta.text) : null
  // Se a pessoa trocou de conversa ou apagou o bilhete enquanto isso, ele não volta.
  const aindaExiste = (await $.store.get(BILHETE + basico.id).catch(nada)) !== undefined
  const completo = claude === null || !aindaExiste ? null : await gravar($, { ...basico, claude })
  if ((await $.session.id()) !== basico.id) return
  if (!aindaExiste) return mudar($, { fase: 'nada' })
  if (completo !== null) return mudar($, { fase: 'guardado', aviso: `Guardado, com o resumo do Claude. ${COMO_ACORDAR}`, guardados: await listar($) })
  // A gravação pode ter falhado pela metade: confere o que ficou antes de dizer que há algo guardado.
  const ficou = await $.store.get(BILHETE + basico.id).catch(nada)
  await mudar($, ehBilhete(ficou) ? { fase: 'guardado', aviso: `O Claude não completou, mas o básico está guardado. ${COMO_ACORDAR}` } : { fase: 'falhou', aviso: FALHOU })
}

/** Botão ou mensagem. Se for gastar, pergunta antes; se não, guarda na hora. Devolve o que aconteceu, em uma frase. */
export async function pedirMimir($: EngineInterface, trabalhando: boolean): Promise<string> {
  const { fase } = await read($, mimir)
  if (fase === 'completando') return 'O bilhete já está sendo guardado.'
  if (ehNova(await $.session.messages())) return 'A conversa ainda está vazia: não há nada para guardar.'
  // Convite feito ou bilhete pedido: não precisa oferecer de novo.
  await $.store.set(CONVIDEI + (await $.session.id()), await $.clock.now()).catch(nada)
  if (trabalhando) {
    await mudar($, { fase: 'espera', aviso: 'Guardo assim que esta resposta acabar.' })
    return 'Guardo assim que esta resposta acabar.'
  }
  const motivo = await porQueNao($)
  if (motivo === null) {
    await mudar($, { fase: 'perguntar', aviso: 'Completar com um resumo do Claude gasta uma resposta curta. O básico é grátis.' })
    // A pergunta fica no painel; se ele não couber na tela, ela aparece na faixa.
    await abrirPainel($).catch(nada)

    return `Escolha ${(await painelNaTela($)) ? 'no Pspsps' : 'na faixa dos gatos'}: com o resumo do Claude (gasta uma resposta curta) ou só o básico, grátis.`
  }

  return (await guardarGratis($, motivo)) ? `Guardado, sem gastar nada (${motivo}). ${COMO_ACORDAR}` : FALHOU
}

/** A resposta acabou: se a pessoa pediu para guardar no meio dela, é agora. */
export async function terminarEspera($: EngineInterface) {
  if ((await read($, mimir)).fase === 'espera') await pedirMimir($, false)
}

/** O bilhete acordado, para ir junto da mensagem. Sai da espera aqui, para não ir duas vezes. */
export async function levarBilhete($: EngineInterface): Promise<{ id: string; texto: string } | null> {
  const { acordar } = await read($, mimir)
  if (acordar === null) return null
  await mudar($, { acordar: null })
  const guardado = await $.store.get(BILHETE + acordar)

  return ehBilhete(guardado) ? { id: acordar, texto: escreverBilhete(guardado) } : null
}

export async function bilheteEntregue($: EngineInterface, id: string, entrou: boolean) {
  if (!entrou) return mudar($, { acordar: id })
  const guardado = await $.store.get(BILHETE + id)
  if (ehBilhete(guardado)) await $.store.set(BILHETE + id, { ...guardado, acordou: await $.clock.now() })
  await mudar($, { guardados: await listar($) })
}

async function acordar($: EngineInterface, id: string) {
  const { segurando } = await read($, mimir)
  if (segurando === null) return mudar($, { acordar: id, oferta: null })
  // Há uma mensagem esperando: o bilhete vai com ela, e não com a próxima.
  await mudar($, { oferta: null, segurando: null })
  liberar(segurando, id)
}

async function deixarDormindo($: EngineInterface, id: string) {
  const { segurando } = await read($, mimir)
  vista = { id, em: 0 }
  await mudar($, { oferta: null, segurando: null })
  if (segurando !== null) liberar(segurando)
}

async function apagar($: EngineInterface, id: string) {
  const sumiu = await $.store.delete(BILHETE + id).then(
    async () => (await $.store.get(BILHETE + id)) === undefined,
    () => false,
  )
  const guardados = await listar($).catch(() => undefined)
  const { oferta, segurando } = await read($, mimir)
  const soltar = sumiu && segurando !== null && oferta?.id === id
  await update($, mimir, atual => ({
    ...atual,
    ...(guardados === undefined ? {} : { guardados }),
    ...(sumiu && atual.oferta?.id === id ? { oferta: null, segurando: null } : {}),
    ...(sumiu && atual.acordar === id ? { acordar: null } : {}),
    ...(sumiu && atual.conversa === id ? { fase: 'nada' as const } : {}),
  }))
  if (soltar) liberar(segurando)
  $.ui.toast(sumiu ? 'Bilhete apagado.' : 'Não consegui apagar o bilhete.', { timeoutMs: 8000 })
}

export async function abrirBilhetes($: EngineInterface) {
  await mudar($, { guardados: await listar($) })
  await $.ui.open({ id: PAINEL_MIMIR, title: 'Bilhetes' })
}

// Fora do clique, que não pode ficar esperando a resposta do Claude.
function completarDepois($: EngineInterface) {
  $.clock.after(1, () => void guardarCompleto($).catch(() => mudar($, { fase: 'falhou', aviso: FALHOU }).catch(nada)))
}

/** O que o Pintinho diz sobre o bilhete desta conversa, e os botões para responder. */
function falar($: EngineInterface, Button: any, { fase, aviso, conversa }: Mimir): { titulo: string; miudo: string; botoes: any } {
  const pedir = async () => {
    const texto = await pedirMimir($, (await lerTarefa($)).desde !== null)
    // Sem nada para guardar, o cartão não muda: o recado vai por um aviso.
    if ((await read($, mimir)).fase === 'nada') $.ui.toast(`Pintinho: ${texto}`, { timeoutMs: 8000 })
  }
  const ver = <Button key="mimir-ver" label="Ver bilhetes" onPress={() => abrirBilhetes($)} />
  const deixar = <Button key="mimir-deixar" label="Agora não" onPress={() => mudar($, { fase: 'nada' })} />
  switch (fase) {
    case 'nada':
      return { titulo: 'Guarda em um bilhete onde você parou, para continuar em uma conversa nova e mais leve.', miudo: '', botoes: [<Button key="a-mimir" label="A mimir" onPress={pedir} />, ver] }
    case 'convite':
      return { titulo: 'Guardo em um bilhete onde você parou?', miudo: `${aviso} Uma conversa nova começa mais leve.`, botoes: [<Button key="mimir-guardar" label="A mimir" variant="primary" onPress={pedir} />, deixar] }
    case 'perguntar':
      return {
        titulo: 'Como guardo?',
        miudo: aviso,
        botoes: [
          <Button key="mimir-completo" label="Com resumo do Claude" variant="primary" onPress={() => completarDepois($)} />,
          <Button key="mimir-basico" label="Só o básico" onPress={() => guardarGratis($, null)} />,
          deixar,
        ],
      }
    case 'guardado':
      return { titulo: '', miudo: aviso, botoes: [ver, <Button key="mimir-apagar" label="Apagar" onPress={() => apagar($, conversa)} />, <Button key="mimir-ok" label="Ok" onPress={() => mudar($, { fase: 'nada' })} />] }
    case 'falhou':
      return { titulo: '', miudo: aviso, botoes: [<Button key="mimir-de-novo" label="Tentar de novo" onPress={pedir} />, deixar] }
    default:
      return { titulo: '', miudo: aviso, botoes: null }
  }
}

/** O cartão do "A mimir" no Pspsps. */
export async function cartaoMimir($: EngineInterface, Button: any) {
  const estado = await read($, mimir)
  const { titulo, miudo, botoes } = falar($, Button, estado)

  return { nome: 'A mimir', texto: [titulo, miudo].filter(parte => parte !== '').join(' '), chama: estado.fase !== 'nada', botoes }
}

/** O bilhete na faixa: só a oferta, que segura a primeira mensagem. O resto fica no Pspsps e vem para cá se ele não estiver na tela. */
export async function desenharMimir($: EngineInterface, e: RenderInput<'AbovePrompt'>) {
  const estado = await read($, mimir)
  const { fase, oferta, segurando, acordar: acordado } = estado
  if (oferta === null && acordado === null && (fase === 'nada' || (await painelNaTela($)))) return null
  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const linha = (titulo: string, miudo: string, botoes: any) => (
    <Box gap={1} alignItems="center" flexWrap="wrap">
      {Svg === null ? null : <Svg source={pintinhoDormindo} alt="Pintinho dormindo" width={56} height={(56 * ALTURA) / LARGURA} />}
      <Box flexDirection="column" flexShrink={1}>
        <Text>{titulo}</Text>
        <Text size="footnote" dimColor>{miudo}</Text>
      </Box>
      <Box gap={1} flexWrap="wrap">{botoes}</Box>
    </Box>
  )

  if (acordado !== null) {
    return linha('Bilhete acordado.', 'Vai junto da sua próxima mensagem.', <Button key="mimir-desfazer" label="Deixar dormindo" onPress={() => mudar($, { acordar: null })} />)
  }
  if (oferta !== null) {
    if (!e.props.isCollapsed) {
      if (vista?.id !== oferta.id) vista = { id: oferta.id, em: await $.clock.now() }
      if (segurando !== null) marcarDesenhado(segurando)
    }
    const quando = segurando === null ? 'junto da próxima mensagem.' : 'junto desta mensagem. Sem resposta em 1 min, ela segue sem ele.'

    return linha(`Pintinho guardou onde você parou em “${oferta.titulo}”.`, `${dataDe(oferta.quando)}. Acordar gasta uns 350 tokens, ${quando}`, [
      <Button key="mimir-acordar" label="Acordar" variant="primary" onPress={() => acordar($, oferta.id)} />,
      <Button key="mimir-dormindo" label="Deixar dormindo" onPress={() => deixarDormindo($, oferta.id)} />,
      <Button key="mimir-ver" label="Ver" onPress={() => abrirBilhetes($)} />,
    ])
  }
  const { titulo, miudo, botoes } = falar($, Button, estado)

  return linha(titulo === '' ? 'A mimir' : `Pintinho: ${titulo.charAt(0).toLowerCase()}${titulo.slice(1)}`, miudo, botoes)
}

/** O painel: ler, acordar e apagar cada bilhete. */
export async function desenharBilhetes($: EngineInterface, e: RenderInput<'Pane'>) {
  const { guardados, acordar: acordado, conversa } = await read($, mimir)
  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg

  return (
    <Box flexDirection="column" gap={2}>
      <Box gap={2} alignItems="center">
        {Svg === null ? null : <Svg source={pintinhoDormindo} alt="Pintinho dormindo" width={96} height={(96 * ALTURA) / LARGURA} />}
        <Text size="footnote" dimColor>{guardados.length === 0 ? 'Nenhum bilhete guardado. Clique em "A mimir" no Pspsps ou escreva: a mimir' : 'Ficam aqui os 10 últimos, por até 30 dias. Só entram na conversa se você acordar um.'}</Text>
      </Box>
      {guardados.map(bilhete => (
        <Box flexDirection="column" gap={1}>
          <Text bold>{bilhete.titulo}</Text>
          <Text size="footnote" dimColor>{`${dataDe(bilhete.quando)} · ${bilhete.lugar}${bilhete.id === conversa ? ' · esta conversa' : ''}${bilhete.acordou === null ? '' : ' · já acordou'}`}</Text>
          <Text size="footnote">{escreverBilhete(bilhete)}</Text>
          <Box gap={1}>
            {acordado === bilhete.id ? <Text size="footnote">Vai junto da próxima mensagem.</Text> : bilhete.id === conversa ? null : <Button key={`acordar-${bilhete.id}`} label="Acordar" onPress={() => acordar($, bilhete.id)} />}
            <Button key={`apagar-${bilhete.id}`} label="Apagar" onPress={() => apagar($, bilhete.id)} />
          </Box>
        </Box>
      ))}
    </Box>
  )
}
