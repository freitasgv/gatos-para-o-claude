import type { EngineInterface, RenderInput } from 'claude-code'

import type { Bloco, Calor } from '../types'
import { escolher, lerAreia, pedirLimpeza, soSugestoes, vaiSair, varrer } from './areia'
import { ALTURA_CAIXA, caixaDeAreia, LARGURA_CAIXA } from './gatos'

export const PAINEL_AREIA = 'areia'

export async function abrirAreia($: EngineInterface) {
  await varrer($).catch(() => undefined)
  await $.ui.open({ id: PAINEL_AREIA, title: 'Caixa de areia' })
}

export const contarTokens = (n: number) => (n < 1000 ? `${n} tokens` : `~${Math.round(n / 1000)} mil tokens`)
const soma = (blocos: readonly Bloco[]) => blocos.reduce((total, { tokens }) => total + tokens, 0)

const conselho = (calor: Calor | null, saem: number, naConversa: number, ocupada: number) => {
  if (saem === 0) return 'Nada marcado para sair.'
  if (calor !== null && calor.restam === 0) return 'Boa hora: a conversa já esfriou, então limpar não custa nada a mais.'
  if (ocupada >= 70) return 'A conversa está bem cheia: vale limpar agora.'
  if (calor !== null && saem < naConversa * 0.25) return 'Ainda não compensa: limpar com a conversa quentinha faz a próxima mensagem reler tudo. Melhor quando ela esfriar.'

  return 'Limpar faz a próxima mensagem reler a conversa uma vez; depois disso, cada passo fica mais leve.'
}

export async function desenharAreia($: EngineInterface, e: RenderInput<'Pane'>, calor: Calor | null) {
  const estado = await lerAreia($)
  const { context } = await $.session.usage()
  const ocupada = context.percent ?? 0
  const { blocos, limpeza } = estado
  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const saem = blocos.filter(bloco => vaiSair(estado, bloco))
  const total = soma(saem)
  // Um grupo por pedido da pessoa, do mais recente para o mais antigo.
  const turnos = [...new Set(blocos.map(({ turno }) => turno))].sort((a, b) => b - a)

  const linha = (bloco: Bloco) => {
    const sai = vaiSair(estado, bloco)

    return (
      <Box gap={1} alignItems="center">
        <Button key={`bloco-${bloco.id}`} label={sai ? 'Sai' : 'Fica'} {...(sai ? { variant: 'primary' as const } : {})} onPress={() => escolher($, [bloco.id], !sai)} />
        <Box flexDirection="column" flexShrink={1}>
          <Text dimColor={sai}>{bloco.frase}</Text>
          <Text size="footnote" dimColor>{`${contarTokens(bloco.tokens)}${bloco.motivo === null ? '' : ` · ${bloco.motivo}`}`}</Text>
        </Box>
      </Box>
    )
  }

  const grupo = (turno: number) => {
    const daqui = blocos.filter(bloco => bloco.turno === turno)
    const todos = daqui.every(bloco => vaiSair(estado, bloco))

    return (
      <Box flexDirection="column" gap={1}>
        <Box gap={1} alignItems="center" justifyContent="space-between">
          <Text bold wrap="truncate-end">{daqui[0]?.pedido || 'Começo da conversa'}</Text>
          <Button key={`turno-${turno}`} label={todos ? 'Manter tudo' : 'Tirar tudo'} onPress={() => escolher($, daqui.map(({ id }) => id), !todos)} />
        </Box>
        {daqui.map(linha)}
      </Box>
    )
  }

  return (
    <Box flexDirection="column" gap={2}>
      <Box gap={2} alignItems="center">
        {Svg === null ? null : <Svg source={caixaDeAreia(saem.length > 0)} alt="Cadu na caixa de areia" width={LARGURA_CAIXA} height={ALTURA_CAIXA} />}
        <Box flexDirection="column" flexShrink={1}>
          <Text bold>{saem.length === 0 ? 'Caixa limpinha' : `${saem.length} ${saem.length === 1 ? 'bloco sai' : 'blocos saem'}: ${contarTokens(total)}`}</Text>
          {limpeza === null ? null : <Text size="footnote" dimColor>{`Última limpeza: ${limpeza.quantos} blocos, ${contarTokens(limpeza.tokens)}`}</Text>}
        </Box>
      </Box>
      <Text size="footnote">{conselho(calor, total, (context.window * ocupada) / 100, ocupada)}</Text>
      <Text size="footnote" dimColor>As suas mensagens e as respostas do Claude nunca saem. O que sai fica guardado em um arquivo, e ele pode reler se precisar.</Text>
      <Box gap={1} flexWrap="wrap">
        {saem.length === 0 ? null : (
          <Button key="limpar" label="Limpar a caixa" variant="primary" onPress={async () => {
            $.ui.toast('Cadu: já vou enterrar. Se houver uma tarefa andando, espero ela acabar.', { timeoutMs: 8000 })
            void pedirLimpeza($).catch(() => $.ui.toast('Cadu: não consegui limpar agora. Digite /compact caixa de areia.', { timeoutMs: 12_000 }))
          }} />
        )}
        <Button key="sugestoes" label="Só as sugestões" onPress={() => soSugestoes($)} />
        <Button key="nada" label="Manter tudo" onPress={() => escolher($, blocos.map(({ id }) => id), false)} />
        <Button key="varrer" label="Olhar de novo" onPress={() => varrer($)} />
      </Box>
      {blocos.length === 0 ? <Text dimColor>Nada grande para tirar ainda. Só aparecem saídas de ferramentas de antes da sua última mensagem.</Text> : turnos.map(grupo)}
    </Box>
  )
}
