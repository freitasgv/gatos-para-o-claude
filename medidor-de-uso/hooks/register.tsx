import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Calor } from '../types'
import { abrirPainel, desenharFileira, desenharPainel, olharAgentes, PAINEL } from './agentes'
import { avisarAcabando, avisarRenovado, testarAviso } from './avisos'
import { ALTURA, GATOS, humorDe, LARGURA } from './gatos'
import { GUARDADOS, inteiro, juntar, lembrar, ler, medirCalor, MINUTO_MS, NOMES, quando, situar } from './limites'
import { miar, ouvirMiados, silenciar } from './sons'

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

let relogio: { cancel: () => void } | undefined

// Traz o que outras conversas leram, percebe renovações e conta o tempo da conversa quentinha.
async function conferir($: EngineInterface) {
  const atual = await read($, uso)
  const agora = await $.clock.now()
  const { context, promptCache } = await $.session.usage()
  const limites = situar(juntar(atual?.limites ?? [], await lembrar($)), agora)
  const novo = { conversa: context.percent ?? atual?.conversa ?? null, calor: medirCalor(promptCache, agora), limites }

  if (JSON.stringify(novo) !== JSON.stringify(atual)) {
    await update($, uso, () => novo)
  }
  await avisarRenovado($, limites, agora).catch(nada)
  await olharAgentes($).catch(nada)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const { context, rateLimits, promptCache } = await $.session.usage()
    const agora = await $.clock.now()
    const guardados = await lembrar($)
    // Aqui não se sabe a idade da leitura da conversa; a guardada, que tem data, vale mais.
    const daConversa = ler(rateLimits, agora).filter(limite => !guardados.some(({ kind }) => kind === limite.kind))
    await update($, uso, () => ({
      conversa: context.percent ?? null,
      calor: medirCalor(promptCache, agora),
      limites: situar(juntar(guardados, daConversa), agora),
    }))

    relogio?.cancel()
    relogio = $.clock.every(MINUTO_MS / 2, () => void conferir($).catch(nada))
    await $.command.register({ name: 'gatos', description: 'Abre o painel dos filhotes; ou: teste, silêncio, miar', argumentHint: '[teste | silêncio | miar]', immediate: true }).catch(nada)
    await olharAgentes($).catch(nada)

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    const agora = await $.clock.now()
    const novos = ler(e.rateLimits, agora)
    const limites = juntar(novos, await lembrar($))
    const naFaixa = situar(limites, agora)
    await update($, uso, () => ({ conversa: e.context.percent ?? null, calor: medirCalor(e.promptCache, agora), limites: naFaixa }))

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

  on('turn.complete', async ($, e, next) => {
    const fim = await next(e)
    if (e.agentId !== undefined) {
      await olharAgentes($).catch(nada)
      return fim
    }

    fimDaResposta = e.reason === 'aborted' ? null : esperaResposta || e.reason !== 'answer' ? 'preciso' : 'terminei'
    esperaResposta = false

    return fim
  })

  // O app diz quando a conversa parou para esperar a pessoa: pergunta ou permissão, de quem quer que seja.
  // E quando ficou livre: a resposta acabou e não há agente trabalhando. Ninguém espera por este evento,
  // então o miado pode tocar aqui mesmo, sem atrasar nada.
  on('session.state', async ($, e, next) => {
    const visto = await next(e)
    if (e.status === 'waiting') await miar($, 'preciso').catch(nada)
    if (e.status === 'idle' && fimDaResposta !== null) {
      const qual = fimDaResposta
      fimDaResposta = null
      await miar($, qual).catch(nada)
    }

    return visto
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
    await abrirPainel($)

    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PAINEL }, ($, e) => desenharPainel($, e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const atual = await read($, uso)
    const fileira = e.props.hasSurvey ? null : await desenharFileira($, e)

    if (e.props.hasSurvey || (atual === null && fileira === null)) {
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

    if (medidores.length === 0 && fileira === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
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
                    source={gato.desenhar(usado, id === 'conversa' && esfriou)}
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
        </Box>
        {fileira}
      </Box>
    )
  })
}
