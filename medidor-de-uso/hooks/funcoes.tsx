import type { EngineInterface, RenderInput } from 'claude-code'

import type { Uso } from '../types'
import { abrirAreia } from './areia-painel'
import { testarAviso } from './avisos'
import { ALTURA, ALTURA_CAIXA, caixaDeAreia, GATOS, LARGURA, LARGURA_CAIXA, pintinhoDormindo } from './gatos'
import { cartaoMimir } from './mimir'
import { cartaoRacao, lerTarefa } from './racao'
import { estaMudo, lerVolume, mudarVolume, ouvirMiados, silenciar } from './sons'

// As funções dos gatos no Pspsps: cada uma com o desenho, o que faz e os botões dela.

const LARGURA_DO_DESENHO = 72

/** O que um cartão diz. `chama`: há algo para responder ou uma boa hora, e o texto não fica apagado. */
export type Cartao = { nome: string; texto: string; chama?: boolean; botoes: any }

async function somarVolume($: EngineInterface, quanto: number) {
  await mudarVolume($, (await lerVolume($)) + quanto)
  $.ui.invalidate('ui.render')
}

// Limpar compensa com a conversa cheia, ou fria e com algo para tirar.
const horaDaAreia = (uso: Uso | null, trabalhando: boolean) => {
  const cheia = uso?.conversa ?? 0
  if (cheia >= 70) return 'Boa hora: a conversa está bem cheia.'

  return !trabalhando && uso?.calor?.restam === 0 && cheia >= 25 ? 'Boa hora: a conversa já esfriou.' : null
}

export async function desenharFuncoes($: EngineInterface, e: RenderInput<'Pane'>, uso: Uso | null) {
  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const mudo = await estaMudo($)
  const volume = await lerVolume($)
  const hora = horaDaAreia(uso, (await lerTarefa($)).desde !== null)
  const racao = await cartaoRacao($, Button, uso?.limites ?? [])

  const cartao = ({ nome, texto, chama, botoes }: Cartao, desenho: string, alt: string, [largura, altura]: readonly [number, number] = [LARGURA, ALTURA]) => (
    <Box gap={1} alignItems="flex-start">
      {Svg === null ? null : (
        <Box flexShrink={0}>
          <Svg source={desenho} alt={alt} width={LARGURA_DO_DESENHO} height={(LARGURA_DO_DESENHO * altura) / largura} />
        </Box>
      )}
      <Box flexDirection="column" gap={1} flexShrink={1}>
        <Box flexDirection="column">
          <Text bold>{nome}</Text>
          <Text size="footnote" dimColor={chama !== true}>{texto}</Text>
        </Box>
        <Box gap={1} alignItems="center" flexWrap="wrap">{botoes}</Box>
      </Box>
    </Box>
  )

  return (
    <Box flexDirection="column" gap={2}>
      <Text dimColor>O que os gatos fazem</Text>
      {cartao(await cartaoMimir($, Button), pintinhoDormindo, 'Pintinho dormindo')}
      {cartao(
        {
          nome: 'Caixa de areia',
          texto: `Tira da conversa só o que você marcar, sem resumir o resto.${hora === null ? '' : ` ${hora}`}`,
          chama: hora !== null,
          botoes: <Button key="areia" label="Abrir a caixa" onPress={() => abrirAreia($)} />,
        },
        caixaDeAreia(true),
        'Cadu na caixa de areia',
        [LARGURA_CAIXA, ALTURA_CAIXA],
      )}
      {cartao(racao, racao.desenho, racao.alt, racao.tamanho)}
      {cartao(
        {
          nome: 'Miados e avisos',
          texto: `${mudo ? 'Os miados estão desligados.' : 'Pintinho mia quando o Claude termina; Ricardo, quando precisa de você.'} Eles também avisam quando um limite está acabando.`,
          botoes: [
            <Button key="ouvir-miados" label="Ouvir miados" onPress={() => ouvirMiados($)} />,
            <Button
              key="silenciar"
              label={mudo ? 'Voltar a miar' : 'Silenciar miados'}
              onPress={async () => {
                await silenciar($, !mudo)
                $.ui.invalidate('ui.render')
              }}
            />,
            <Button key="testar-avisos" label="Testar avisos" onPress={() => testarAviso($)} />,
            <Box gap={1} alignItems="center">
              <Text size="footnote">{`Volume: ${volume}`}</Text>
              <Button key="volume-menos" label="−" onPress={() => somarVolume($, -10)} />
              <Button key="volume-mais" label="+" onPress={() => somarVolume($, 10)} />
            </Box>,
          ],
        },
        GATOS.ricardo.desenhar(97),
        'Ricardo miando',
      )}
    </Box>
  )
}
