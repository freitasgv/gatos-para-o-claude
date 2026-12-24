import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Calor } from '../types'
import { desenharFileira, olharAgentes } from './agentes'
import { apagarEscritas, escritaTerminou, espiar, pararDeEspiar, zerarAoVivo } from './aovivo'
import { avisarAcabando, avisarRenovado, testarAviso } from './avisos'
import { alternarAjudantes, ajudantes, estaoLigados } from './ajudantes'
import { ALTURA, GATOS, humorDe, LARGURA } from './gatos'
import { GUARDADOS, inteiro, juntar, lembrar, ler, medirCalor, MINUTO_MS, NOMES, quando, situar } from './limites'
import { limpar, SENHA, varrer, escolher, lerAreia, vaiSair } from './areia'
import { abrirAreia, contarTokens, desenharAreia, PAINEL_AREIA } from './areia-painel'
import { pedeMimir } from './bilhete'
import { abrirBilhetes, bilheteEntregue, comecarMimir, convidar, desenharBilhetes, desenharMimir, levarBilhete, mensagemNova, oferecerNaPrimeira, PAINEL_MIMIR, pedirMimir, podeMimir, terminarEspera } from './mimir'
import { abrirPainel, abrirParaATarefa, abrirSozinho, chamaOsGatos, estaFechado, marcarFechado, PAINEL, pedeAreia } from './painel'
import { anotarCache, baterNaPorta, desenharPorta, esquecerTamanho, lembrarCache, limparAnotacoes } from './porta'
import { chegouNaPorta, rodou, saiuDaPorta, zerarPorteiro } from './porteiro'
import { chamarVizinhas, comecarProgresso, ferramentaComecou, ferramentaTerminou, mudarEstado, publicar } from './progresso'
import { desenharPspsps } from './pspsps'
import { comecarTarefa, darRacao, lerTarefa, pedeRacao, racaoEscrita, terminarTarefa, contarMinutos } from './racao'
import { esperarClique } from './segurar'
import { lerVolume, miar, mudarVolume, ouvirMiados, silenciar } from './sons'
import { soDaPessoa } from './texto'

const uso = atom({ plugin: 'medidor-de-uso', key: 'uso' } as const, null, { shape: 'uso-3' })

// Qual gato cuida de cada medidor; sem gato, ou no terminal, aparece uma barra.
const GATO_DE: Record<string, (typeof GATOS)[keyof typeof GATOS]> = {
  conversa: GATOS.pintinho,
  five_hour: GATOS.ricardo,
  seven_day: GATOS.cadu,
}
const ALTURA_NA_FAIXA = 42

const cor = (usado: number) => (usado >= 90 ? 'error' : usado >= 70 ? 'warning' : 'claude')

// Durante uma resposta o prazo se renova a cada pedido, então os minutos não dizem nada.
const temperatura = ({ restam, esfriando }: Calor, trabalhando: boolean) =>
  trabalhando ? 'quentinha' : restam === 0 ? 'esfriou' : esfriando ? `esfria em ${restam} min` : `quentinha por ${restam} min`

const nada = () => undefined

// O som toca por fora do evento, para nunca atrasar uma resposta, uma pergunta ou uma permissão.
function chamar($: EngineInterface, qual: 'terminei' | 'preciso') {
  $.clock.after(1, () => void miar($, qual).catch(nada))
}

// Marcado durante a resposta, usado e apagado no fim dela.
let esperaResposta = false
// Qual miado dar quando a conversa ficar livre; nenhum se a pessoa interrompeu.
let fimDaResposta: 'terminei' | 'preciso' | null = null

// Enquanto trabalha, a conversa dá notícia às outras.
let ocupada = false

let relogio: { cancel: () => void } | undefined

// Traz o que outras conversas leram, percebe renovações e conta o tempo da conversa quentinha.
async function conferir($: EngineInterface) {
  const atual = await read($, uso)
  const agora = await $.clock.now()
  const { context, promptCache } = await $.session.usage()
  const limites = situar(juntar(atual?.limites ?? [], await lembrar($)), agora)
  const novo = { conversa: context.percent ?? atual?.conversa ?? null, calor: medirCalor(await lembrarCache($, promptCache).catch(nada), agora), limites }

  if (JSON.stringify(novo) !== JSON.stringify(atual)) {
    await update($, uso, () => novo)
  }
  await avisarRenovado($, limites, agora).catch(nada)
  await olharAgentes($).catch(nada)
  await contarMinutos($).catch(nada)
  await convidar($, ocupada).catch(nada)
  if (ocupada) await publicar($).catch(nada)
  await chamarVizinhas($).catch(nada)
}

export const register: Register = on => {
  on('engine.create', async ($, e, next) => {
    const beneath = await next(e)
    const espera = { clique: ({ desde, ms }: { desde: number; ms: number }) => esperarClique((ms, fn) => beneath.clock.after(ms, fn), desde, ms) }

    return { ...beneath, espera }
  })

  on('session.start', async ($, e, next) => {
    const { context, rateLimits, promptCache } = await $.session.usage()
    const agora = await $.clock.now()
    const guardados = await lembrar($)
    const cache = await lembrarCache($, promptCache).catch(nada)
    // Aqui não se sabe a idade da leitura da conversa; a guardada, que tem data, vale mais.
    const daConversa = ler(rateLimits, agora).filter(limite => !guardados.some(({ kind }) => kind === limite.kind))
    await update($, uso, () => ({
      conversa: context.percent ?? null,
      calor: medirCalor(cache, agora),
      limites: situar(juntar(guardados, daConversa), agora),
    }))

    relogio?.cancel()
    relogio = $.clock.every(MINUTO_MS / 2, () => void conferir($).catch(nada))
    await $.command.register({ name: 'gatos', description: 'Abre o painel dos gatos; ou: teste, silêncio, miar, volume, ajudantes', argumentHint: '[teste | silêncio | miar | volume 40 | ajudantes]', immediate: true }).catch(nada)
    await $.command.register({ name: 'pspsps', description: 'Chama os gatos: mostra o andamento de cada tarefa', immediate: true }).catch(nada)
    await $.command.register({ name: 'areia', description: 'Abre a caixa de areia: escolha o que tirar da conversa sem resumir o resto', immediate: true }).catch(nada)
    await $.command.register({ name: 'racao', description: 'Dá ração: libera mais agentes para acelerar a tarefa, gastando mais rápido', argumentHint: '[tarefa]', immediate: true }).catch(nada)
    await $.command.register({ name: 'mimir', description: 'Guarda em um bilhete onde você parou, para uma conversa nova; ou: ver', argumentHint: '[ver]', immediate: true }).catch(nada)
    await limparAnotacoes($).catch(nada)
    await comecarMimir($).catch(nada)
    await olharAgentes($).catch(nada)
    // Sem esperar: onde nada desenha painéis, a conversa começa do mesmo jeito.
    void abrirSozinho($).catch(nada)

    return next(e)
  })

  // Conversa limpa ou trocada: a que entrou pode ser nova, e o bilhete da outra não fica na tela.
  on('session.load', async ($, e, next) => {
    const trocada = await next(e)
    $.clock.after(1, () => void comecarMimir($).catch(nada))

    return trocada
  })

  on('session.measure', async ($, e, next) => {
    const agora = await $.clock.now()
    const novos = ler(e.rateLimits, agora)
    const limites = juntar(novos, await lembrar($))
    const naFaixa = situar(limites, agora)
    const cache = await lembrarCache($, e.promptCache).catch(nada)
    await anotarCache($).catch(nada)
    await update($, uso, () => ({ conversa: e.context.percent ?? null, calor: medirCalor(cache, agora), limites: naFaixa }))

    if (novos.length > 0) {
      await $.store.set(GUARDADOS, limites).catch(nada)
      await avisarAcabando($, naFaixa, agora).catch(nada)
    }

    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const chamado = await next(e)
    if (chamado.deny === undefined) await olharAgentes($, true).catch(nada)

    return chamado
  })

  // As partes simples do trabalho podem ir para ajudantes mais baratos, sem a pessoa precisar pedir.
  on('prompt.compose', async ($, e, next) => {
    const montado = await next(e)
    const texto = ajudantes(e.model, e.tools)
    if (texto === null || !(await estaoLigados($).catch(() => false))) return montado

    return { sections: [...montado.sections, { id: 'medidor-de-uso:ajudantes', text: texto, scope: 'session' }] }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      ocupada = true
      await comecarTarefa($).catch(nada)
      await comecarProgresso($, e.text).catch(nada)
      // Turno sem mensagem da pessoa continua a mesma tarefa.
      if (e.text.trim() !== '') {
        await mensagemNova($).catch(nada)
        await zerarAoVivo($).catch(nada)
        await zerarPorteiro($).catch(nada)
        // Sem esperar: abrir o painel não pode segurar a resposta.
        void abrirParaATarefa($).catch(nada)
      }
    }

    return next(e)
  })

  // Só olha o código passar: cada pedaço segue na hora, e a resposta é a mesma com ou sem o painel.
  on('turn.step', async function* ($, e, next) {
    const laco = e.agentId ?? ''
    try {
      const resposta = next(e)
      for await (const pedaco of resposta) {
        try {
          espiar($, laco, pedaco)
        } catch {
          // Um pedaço que não se entende não pode custar a resposta.
        }
        yield pedaco
      }

      return resposta.result
    } finally {
      pararDeEspiar($, laco)
    }
  })

  on('turn.complete', async ($, e, next) => {
    const fim = await next(e)
    if (e.agentId !== undefined) {
      await olharAgentes($).catch(nada)
      return fim
    }

    fimDaResposta = e.reason === 'aborted' ? null : esperaResposta || e.reason !== 'answer' ? 'preciso' : 'terminei'
    esperaResposta = false
    await terminarTarefa($).catch(nada)
    await apagarEscritas($).catch(nada)
    ocupada = false
    if ((await lerAreia($)).blocos.length > 0) await varrer($).catch(nada)
    await mudarEstado($, fimDaResposta === 'preciso' ? 'esperando' : 'terminou').catch(nada)
    // Por fora do evento, para o fim da resposta não esperar por isto.
    $.clock.after(1, () => void terminarEspera($).then(() => convidar($, ocupada)).catch(nada))

    return fim
  })

  // O app diz quando a conversa parou para esperar a pessoa: pergunta ou permissão, de quem quer que seja.
  // E quando ficou livre: a resposta acabou e não há agente trabalhando. Ninguém espera por este evento,
  // então o miado pode tocar aqui mesmo, sem atrasar nada.
  on('session.state', async ($, e, next) => {
    const visto = await next(e)
    if (e.status === 'waiting') {
      await mudarEstado($, 'esperando').catch(nada)
      await miar($, 'preciso').catch(nada)
    }
    if (e.status === 'busy' && ocupada) await mudarEstado($, 'trabalhando').catch(nada)
    if (e.status === 'idle' && fimDaResposta !== null) {
      const qual = fimDaResposta
      fimDaResposta = null
      await miar($, qual).catch(nada)
    }

    return visto
  })

  // Só olha: a ferramenta roda igual, com ou sem o painel.
  on('tool.call', async ($, e, next) => {
    await ferramentaComecou($, e).catch(nada)
    const feito = await next(e)
    const resultado = feito.isError === true ? undefined : feito.result
    await ferramentaTerminou($, e, resultado).catch(nada)
    await escritaTerminou($, e, resultado).catch(nada)
    await saiuDaPorta($, e.tool_use_id).catch(nada)

    return feito
  })

  // O Cadu na porta: anota o que o app decidiu e devolve a mesma decisão, sem esperar por nada.
  on('tool.check', async ($, e, next) => {
    const veredito = await next(e)
    try {
      chegouNaPorta(e, veredito.decision)
    } catch {
      // Um pedido que não se entende só fica sem patinha.
    }

    return veredito
  }).catch(($, e, next) => next(e))
  // Só acontece quando a ferramenta roda de verdade: uma permissão negada volta como erro, igual a uma falha.
  on('tool.run', ($, e, next) => {
    rodou(e.tool_use_id)

    return next(e)
  })

  // Reforço para perguntas e permissões. Só escuta: quem decide continua sendo a pessoa.
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e, next) => {
    chamar($, 'preciso')

    return next(e)
  })
  on('classic.PermissionRequest', ($, e, next) => {
    chamar($, 'preciso')

    return next(e)
  })

  // No fim da resposta, o Claude conta ao app se ficou parado esperando a pessoa.
  on('tool.call', { tool: 'mcp__ccd_turn__wrap_up' }, ($, e, next) => {
    if (e.agentId === undefined) esperaResposta = (e as { blocked?: unknown }).blocked === true

    return next(e)
  })

  // O app segura comandos com barra até a tarefa acabar, mas entrega mensagens comuns no meio dela.
  on('prompt.submit', async ($, e, next) => {
    if (e.command !== undefined || e.isMeta || !['composer', 'sdk', 'bridge'].includes(e.origin.kind)) return next(e)
    // O bilhete que a pessoa acordou vai junto da mensagem, qualquer que seja o caminho dela aqui dentro.
    const mandar = async (pedido: typeof e) => {
      const bilhete = await levarBilhete($).catch(() => null)
      if (bilhete === null) return next(pedido)
      const entrou = await next({ ...pedido, context: [...(pedido.context ?? []), bilhete.texto] })
      await bilheteEntregue($, bilhete.id, entrou.drop === undefined).catch(nada)

      return entrou
    }
    const escrito = soDaPessoa(e.text)
    // Chamar um painel não precisa de resposta do Claude.
    if (chamaOsGatos(escrito)) {
      await chamarVizinhas($).catch(nada)
      await abrirPainel($).catch(nada)

      return { drop: 'Os gatos vieram! O painel Pspsps está na lateral.' }
    }
    if (pedeAreia(escrito)) {
      await abrirAreia($).catch(nada)

      return { drop: 'A caixa de areia está aberta na lateral.' }
    }
    if (pedeMimir(escrito)) return { drop: `Pintinho: ${await pedirMimir($, ocupada || e.turnId !== undefined).catch(() => 'não consegui guardar o bilhete.')}` }
    if (!pedeRacao(escrito)) {
      const { perguntou, drop } = await baterNaPorta($, e, next.signal).catch(() => ({ perguntou: false, drop: undefined }))
      if (drop !== undefined) return { drop }
      // Conversa nova com um bilhete dormindo: a primeira mensagem espera a resposta a ele.
      if (!perguntou) await oferecerNaPrimeira($, e, next.signal).catch(nada)

      return mandar(e)
    }
    const limites = (await read($, uso))?.limites ?? []

    // Sem tarefa andando, não há o que acelerar: guarda para a próxima e não gasta uma resposta com isso.
    if ((await lerTarefa($)).desde === null) return { drop: await darRacao($, limites, 'mensagem') }

    const recado = await racaoEscrita($, limites).catch(() => null)

    return mandar(recado === null ? e : { ...e, context: [...(e.context ?? []), recado] })
  })

  // O app só aceita nome de comando sem acento; "/ração" chega pelo prompt.submit, acima.
  on('command.run', { command: 'racao' }, async ($, e) => {
    const pedido = e.args.trim()
    const texto = await darRacao($, (await read($, uso))?.limites ?? [], 'comando')
    const { desde, porcoes } = await lerTarefa($)

    // "/racao faça tal coisa": serve e já começa, como se a pessoa tivesse mandado a mensagem.
    if (pedido !== '' && desde === null && porcoes > 0) {
      // Só depois que o comando termina; de dentro dele, a mensagem ficaria esperando por si mesma.
      $.clock.after(1, () => void $.prompt.submit({ text: pedido, asUser: true }).catch(nada))
    }

    return { text: texto, isTextDisplayOnly: true }
  })

  on('command.run', { command: 'pspsps' }, async $ => {
    await chamarVizinhas($).catch(nada)
    await abrirPainel($)

    return {}
  })

  on('command.run', { command: 'areia' }, async $ => {
    await abrirAreia($)

    return {}
  })

  on('command.run', { command: 'mimir' }, async ($, e) => {
    if (e.args.trim() !== '') {
      await abrirBilhetes($)

      return {}
    }

    return { text: `Pintinho: ${await pedirMimir($, ocupada)}`, isTextDisplayOnly: true }
  })

  on('ui.close', async ($, e, next) => {
    const fim = await next(e)
    if (e.id === PAINEL && e.origin.kind === 'person') await marcarFechado($).catch(nada)

    return fim
  })

  // Só responde quando o pedido é da caixa de areia; o /compact comum continua resumindo como sempre.
  on('session.compact', async ($, e, next) => {
    if (e.instructions?.trim() !== SENHA || e.agentId !== undefined) {
      const resumo = await next(e)
      if (e.agentId === undefined && !('skip' in resumo && resumo.skip !== undefined)) await esquecerTamanho($).catch(nada)

      return resumo
    }
    const limpa = await limpar($, e.messages)
    if (limpa === null) return { skip: 'Nada marcado na caixa de areia. A conversa ficou como estava.' }
    $.ui.toast(`Cadu: enterrei ${limpa.quantos} ${limpa.quantos === 1 ? 'bloco' : 'blocos'}, ${contarTokens(limpa.tokens)} a menos.`, { timeoutMs: 10_000 })
    await esquecerTamanho($).catch(nada)

    return { messages: limpa.mensagens }
  }).catch(($, e, next) =>
    // Se algo der errado aqui, nada de cair no resumo comum, que perderia detalhes.
    e.instructions?.trim() === SENHA ? { skip: 'A caixa de areia falhou, e a conversa ficou como estava.' } : next(e),
  )

  // Botão direito em uma ferramenta da conversa: marca aquele bloco.
  on('ui.render', { component: 'ContextMenu' }, async ($, e, next) => {
    const { row } = e.props
    if (row?.component !== 'ToolUse') return next(e)
    const estado = await lerAreia($)
    const bloco = estado.blocos.find(({ id }) => id === row.requestId)
    const sai = bloco === undefined ? estado.escolhas[row.requestId] === true : vaiSair(estado, bloco)
    const { Button } = $.ui.resolve(e)

    return (
      <Button key="areia" onPress={() => escolher($, [row.requestId], !sai)}>
        {sai ? 'Manter na conversa' : 'Jogar na caixa de areia'}
      </Button>
    )
  })

  on('command.run', { command: 'gatos' }, async ($, e) => {
    const pedido = e.args.trim().toLowerCase()

    if (pedido === 'teste') {
      const texto = await testarAviso($)
      $.clock.after(1, () => void ouvirMiados($).catch(nada))

      return { text: `${texto} Você também deve ouvir os dois miados.`, isTextDisplayOnly: true }
    }
    if (pedido === 'silêncio' || pedido === 'silencio' || pedido === 'miar') {
      await silenciar($, pedido !== 'miar')

      return { text: pedido === 'miar' ? 'Os gatos voltaram a miar.' : 'Os gatos vão ficar quietinhos. Para voltar: /gatos miar', isTextDisplayOnly: true }
    }
    if (/^volume\b/.test(pedido)) {
      const valor = /^volume\s+(\d{1,3})\s*%?$/.exec(pedido)?.[1]
      if (valor === undefined || Number(valor) > 100) return { text: `O volume dos miados está em ${await lerVolume($)}. Para mudar, de 0 a 100: /gatos volume 40`, isTextDisplayOnly: true }
      const volume = await mudarVolume($, Number(valor))
      $.ui.invalidate('ui.render')

      return { text: `Volume dos miados: ${volume}.`, isTextDisplayOnly: true }
    }
    if (pedido === 'ajudantes') return { text: await alternarAjudantes($), isTextDisplayOnly: true }
    await abrirPainel($)

    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PAINEL_AREIA }, async ($, e) => desenharAreia($, e, (await read($, uso))?.calor ?? null))

  on('ui.render', { component: 'Pane', requestId: PAINEL_MIMIR }, ($, e) => desenharBilhetes($, e))

  on('ui.render', { component: 'Pane', requestId: PAINEL }, async ($, e) => desenharPspsps($, e, (await read($, uso))?.limites ?? []))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const atual = await read($, uso)
    const fileira = e.props.hasSurvey ? null : await desenharFileira($, e)

    // Um cartão por vez: a pergunta do Pintinho segura a mensagem antes da do Ricardo.
    const porta = e.props.hasSurvey ? null : await desenharPorta($, e, atual?.conversa ?? 0).catch(() => null)

    // O cartão que segura uma mensagem tem a vez; o bilhete espera.
    const bilhete = e.props.hasSurvey || porta !== null ? null : await desenharMimir($, e).catch(() => null)

    if (e.props.hasSurvey || (atual === null && fileira === null && porta === null && bilhete === null)) {
      return next(e)
    }

    const agora = await $.clock.now()
    const medidores = (atual?.limites ?? []).map(limite => {
      const renovado = limite.renovado || (limite.renovaEm !== null && limite.renovaEm <= agora)
      const usado = renovado ? 0 : inteiro(limite.usado)
      const faltam = `faltam ${limite.antigo ? 'cerca de ' : ''}${100 - usado}%`
      const renova = limite.renovaEm === null ? '' : ` · renova ${quando(limite.renovaEm, agora)}`

      return { id: limite.kind, nome: NOMES[limite.kind] ?? limite.kind, usado, numero: '', texto: renovado ? 'limite renovado' : `${faltam}${renova}`, alerta: usado >= 70 }
    })
    const calor = atual?.calor ?? null
    const esfriou = calor !== null && calor.restam === 0 && !e.props.isWorking
    const comendo = (await lerTarefa($)).porcoes > 0
    const cheia = atual?.conversa ?? 0
    const horaDaAreia = cheia >= 70 || (esfriou && cheia >= 25)
    const fechado = await estaFechado($)
    const mimir = atual !== null && (atual.calor !== null || (atual.conversa ?? 0) > 0) && porta === null && (await podeMimir($))

    if (atual !== null && atual.conversa !== null) {
      const usado = inteiro(atual.conversa)
      medidores.unshift({
        id: 'conversa',
        nome: 'Conversa',
        usado,
        numero: calor === null ? '' : `${usado}%`,
        texto: calor === null ? `${usado}% ocupada` : temperatura(calor, e.props.isWorking),
        alerta: calor === null && usado >= 70,
      })
    }

    if (medidores.length === 0 && fileira === null && porta === null && bilhete === null) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
    const altura = e.surface === 'terminal' ? 1 : 0.3
    const fundo = e.surface === 'terminal' ? 'userMessageBackground' : 'promptBorder'

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexWrap="wrap" columnGap={3}>
          {medidores.map(({ id, nome, usado, numero, texto, alerta }) => {
            const gato = Svg === null ? undefined : GATO_DE[id]
            const rotulo = gato === undefined ? nome : `${gato.nome} · ${nome.toLowerCase()}`

            return (
              <Box gap={1} alignItems="center">
                {Svg !== null && gato !== undefined ? (
                  <Svg
                    source={gato.desenhar(usado, (id === 'conversa' && esfriou) || (id === 'five_hour' && comendo))}
                    alt={`${gato.nome}: ${humorDe(gato, usado)}`}
                    width={(ALTURA_NA_FAIXA * LARGURA) / ALTURA}
                    height={ALTURA_NA_FAIXA}
                  />
                ) : (
                  <Box width={10} height={altura} backgroundColor={fundo}>
                    <Box width={`${usado}%`} height={altura} backgroundColor={cor(usado)} />
                  </Box>
                )}
                <Box flexDirection={gato === undefined ? 'row' : 'column'} columnGap={1}>
                  <Box gap={1}>
                    <Text size="footnote" dimColor>
                      {rotulo}
                    </Text>
                    {numero === '' ? null : (
                      <Text size="footnote" tabular color={usado >= 70 ? cor(usado) : undefined}>
                        {numero}
                      </Text>
                    )}
                  </Box>
                  <Text size="footnote" tabular color={alerta ? cor(usado) : id === 'conversa' && calor?.esfriando === true && !e.props.isWorking ? 'warning' : undefined}>
                    {texto}
                  </Text>
                </Box>
              </Box>
            )
          })}
          {fechado ? <Button key="abrir-pspsps" label="Pspsps" onPress={() => abrirPainel($)} /> : null}
          {horaDaAreia ? <Button key="abrir-areia" label="Caixa de areia" onPress={() => abrirAreia($)} /> : null}
          {mimir ? <Button key="a-mimir" label="A mimir" onPress={async () => void (await pedirMimir($, e.props.isWorking))} /> : null}
        </Box>
        {porta}
        {bilhete}
        {fileira}
      </Box>
    )
  })
}
