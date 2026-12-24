import type { EngineInterface, RenderInput } from 'claude-code'

import type { Pedido } from '../types'
import { ALTURA, GATOS, LARGURA } from './gatos'
import { lerPorteiro } from './porteiro'

// A parte do Cadu no Pspsps: uma patinha para cada permissão que o app já resolveu nesta tarefa.

const OURO = '#A58B62'
const svg = (largura: number, altura: number, corpo: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" width="${largura}" height="${altura}" stroke-linecap="round" stroke-linejoin="round">${corpo}</svg>`

const patinha = (x: number, y: number, como: Pedido['como']) =>
  como === 'barrado'
    ? `<path d="M${x + 3} ${y + 3}L${x + 11} ${y + 11}M${x + 11} ${y + 3}L${x + 3} ${y + 11}" stroke="#C9647D" stroke-width="2.2"/>`
    : `<g ${como === 'direto' ? `fill="${OURO}"` : `fill="none" stroke="${OURO}" stroke-width="1.1"`}><ellipse cx="${x + 7}" cy="${y + 9.4}" rx="3.4" ry="2.7"/><circle cx="${x + 2.6}" cy="${y + 5.8}" r="1.3"/><circle cx="${x + 5.4}" cy="${y + 3.4}" r="1.3"/><circle cx="${x + 8.6}" cy="${y + 3.4}" r="1.3"/><circle cx="${x + 11.4}" cy="${y + 5.8}" r="1.3"/></g>`

export const LARGURA_PATINHAS = 168
const POR_FILEIRA = 12
export const alturaDasPatinhas = (quantas: number) => Math.max(1, Math.ceil(quantas / POR_FILEIRA)) * 17 - 2

/** Uma patinha por pedido: cheia se passou direto, só o contorno se foi conferido, um X se foi barrado. */
export const patinhas = (pedidos: readonly Pick<Pedido, 'como'>[]) =>
  svg(LARGURA_PATINHAS, alturaDasPatinhas(pedidos.length), pedidos.map(({ como }, i) => patinha((i % POR_FILEIRA) * 14, Math.floor(i / POR_FILEIRA) * 17, como)).join(''))

const LARGURA_DO_CADU = 56
const BARRADOS_A_VISTA = 3
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Nada enquanto ninguém passou pela porta. O Cadu só anota: quem decide é a pessoa ou o app. */
export async function desenharPortaria($: EngineInterface, e: RenderInput<'Pane'>) {
  const { direto, conferido, barrado, recentes } = await lerPorteiro($)
  if (direto + conferido + barrado === 0) return null
  const { Box, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const conta = [
    ...(direto > 0 ? [`${direto} direto`] : []),
    ...(conferido > 0 ? [plural(conferido, 'conferida', 'conferidas')] : []),
    ...(barrado > 0 ? [plural(barrado, 'barrada', 'barradas')] : []),
  ].join(' · ')

  return (
    <Box flexDirection="column" gap={1}>
      <Text dimColor>Permissões</Text>
      <Box gap={1} alignItems="center">
        {Svg === null ? null : <Svg source={GATOS.cadu.desenhar(0)} alt="Cadu" width={LARGURA_DO_CADU} height={(LARGURA_DO_CADU * ALTURA) / LARGURA} />}
        <Box flexDirection="column" gap={1} flexShrink={1}>
          {Svg === null ? null : <Svg source={patinhas(recentes)} alt="uma patinha para cada permissão recente" width={LARGURA_PATINHAS} height={alturaDasPatinhas(recentes.length)} />}
          <Text size="footnote">{conta}</Text>
        </Box>
      </Box>
      {barrado === 0 ? null : (
        <Box flexDirection="column">
          {recentes.filter(({ como }) => como === 'barrado').slice(-BARRADOS_A_VISTA).reverse().map(({ oque }) => (
            <Text size="footnote" color="warning">{`Barrada: ${oque}`}</Text>
          ))}
        </Box>
      )}
    </Box>
  )
}
