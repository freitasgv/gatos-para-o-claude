import type { EngineInterface, RenderInput } from 'claude-code'

import type { Agente, Andamento, Arquivo, Escrita, EstadoDaConversa, Passo, Uso } from '../types'
import { CENAS, duracao, emAtividade, lerAgentes, situacao } from './agentes'
import { abrirArquivo, lerAoVivo } from './aovivo'
import { nomeDe, porPasta } from './codigo'
import { desenharFuncoes } from './funcoes'
import { ALTURA_FILHOTE, ALTURA_TRILHA, filhote, LARGURA_FILHOTE, LARGURA_TRILHA, trilha } from './gatos'
import type { Passeio } from './gatos'
import { contarPassos, porcento } from './passos'
import { desenharPortaria } from './portaria'
import { lerProgresso } from './progresso'

const PASSEIOS: Record<EstadoDaConversa, Passeio> = { trabalhando: 'andando', esperando: 'esperando', terminou: 'chegou' }
const MARCAS: Record<Passo['estado'], string> = { feito: '✓', agora: '▸', depois: '○' }
const TAMANHO = { width: LARGURA_FILHOTE, height: ALTURA_FILHOTE }

const quantos = (conta: { feitos: number; total: number }) => (conta.total === 0 ? 'sem lista de passos' : `${porcento(conta)}% · ${conta.feitos} de ${conta.total} passos`)

const contarLinhas = (n: number) => (n === 1 ? '1 linha' : `${n} linhas`)
const fraseDaEscrita = ({ tipo, caminho, descricao, linhas }: Escrita) =>
  tipo === 'comando'
    ? `Escrevendo um comando${descricao === '' ? '' : `: ${descricao}`}`
    : `${tipo === 'arquivo' ? 'Escrevendo' : 'Editando'} ${caminho === '' ? 'um arquivo' : nomeDe(caminho)}${linhas === 0 ? '' : ` · ${contarLinhas(linhas)}`}`

const resumoDoArquivo = ({ novo, mais, menos, lido }: Arquivo) =>
  [...(novo ? ['novo'] : []), ...(mais > 0 ? [`+${mais}`] : []), ...(menos > 0 ? [`−${menos}`] : []), ...(lido && mais + menos === 0 && !novo ? ['só leu'] : [])].join(' ')

/** Pspsps: em que pé está a tarefa e o que cada gato sabe fazer. */
export async function desenharPspsps($: EngineInterface, e: RenderInput<'Pane'>, uso: Uso | null) {
  const { estado, mudouEm, lacos } = await lerProgresso($)
  const { lista } = await lerAgentes($)
  const { escritas, arquivos, aberto } = await lerAoVivo($)
  const raiz = await $.session.root().catch(() => '')
  const agora = await $.clock.now()
  const { Box, Button, Code, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const principal = lacos['']

  const barra = (valor: number | null, passeio: Passeio) =>
    Svg !== null ? (
      <Svg source={trilha(valor, passeio)} alt={valor === null ? 'andamento sem porcentagem' : `${valor}%`} width={LARGURA_TRILHA} height={ALTURA_TRILHA} />
    ) : (
      <Box width={20} height={1} backgroundColor="userMessageBackground">
        <Box width={`${valor ?? 0}%`} height={1} backgroundColor="claude" />
      </Box>
    )

  // O código que está saindo agora. A linha comprida é cortada, para o quadro não pular de tamanho.
  const quadro = ({ codigo, tipo, caminho, primeira }: Escrita) =>
    codigo === '' ? null : (
      <Box borderStyle="round" borderColor="promptBorder" paddingX={1}>
        <Code
          source={codigo}
          wrap="truncate-end"
          {...(tipo === 'comando' ? { language: 'bash' } : { path: caminho })}
          {...(tipo === 'arquivo' ? { startLine: primeira } : {})}
        />
      </Box>
    )

  const tarefa = (andamento: Andamento, escrita: Escrita | undefined) => {
    const conta = contarPassos(andamento.passos)
    const tempo = estado === 'terminou' ? `terminou em ${duracao(mudouEm - andamento.desde)}` : `há ${duracao(agora - andamento.desde)}`

    return (
      <Box flexDirection="column" gap={1}>
        {andamento.titulo === '' ? null : <Text bold>{andamento.titulo}</Text>}
        {barra(porcento(conta), PASSEIOS[estado])}
        <Text size="footnote" dimColor>{`${quantos(conta)} · ${tempo}`}</Text>
        {estado === 'terminou' ? null : <Text color={estado === 'esperando' ? 'warning' : undefined}>{estado === 'esperando' ? 'Esperando você' : `Agora: ${escrita === undefined ? andamento.agora : fraseDaEscrita(escrita)}`}</Text>}
        {escrita === undefined || estado !== 'trabalhando' ? null : quadro(escrita)}
        {andamento.passos.length === 0 ? null : (
          <Box flexDirection="column">
            {andamento.passos.map(passo => (
              <Text size="footnote" bold={passo.estado === 'agora'} dimColor={passo.estado !== 'agora'}>
                {`${MARCAS[passo.estado]} ${passo.texto}`}
              </Text>
            ))}
          </Box>
        )}
      </Box>
    )
  }

  // Minimizado, só o essencial.
  if (e.props.placement === 'widget') {
    return principal === undefined ? <Text dimColor>Nenhuma tarefa ainda.</Text> : tarefa(principal, undefined)
  }

  const portaria = await desenharPortaria($, e)
  const funcoes = await desenharFuncoes($, e, uso)

  const cartaoDoAgente = (agente: Agente) => {
    const laco = lacos[agente.id]
    const conta = contarPassos(laco?.passos ?? [])
    const escrita = emAtividade(agente) ? escritas[agente.id] : undefined
    const fazendo = escrita !== undefined ? fraseDaEscrita(escrita) : laco !== undefined && laco.agora !== '' ? laco.agora : agente.fazendo

    const cartao = (
      <Box gap={1} alignItems="center">
        {Svg === null ? null : <Svg source={filhote(agente.pelagem, CENAS[agente.estado])} alt={agente.estado} {...TAMANHO} />}
        <Box flexDirection="column" flexShrink={1}>
          <Text bold>{agente.tarefa}</Text>
          {emAtividade(agente) && fazendo !== '' ? <Text size="footnote">{`Agora: ${fazendo}`}</Text> : null}
          <Text size="footnote" dimColor>
            {`${conta.total === 0 ? '' : `${quantos(conta)} · `}${situacao(agente, agora)}`}
          </Text>
        </Box>
      </Box>
    )

    return escrita === undefined ? (
      cartao
    ) : (
      <Box flexDirection="column" gap={1}>
        {cartao}
        {quadro(escrita)}
      </Box>
    )
  }

  const emUso = new Set(Object.values(escritas).map(({ caminho }) => caminho))
  const linhaDoArquivo = (arquivo: Arquivo) => {
    const agoraMesmo = emUso.has(arquivo.caminho)

    return (
      <Box flexDirection="column" gap={1}>
        <Box gap={1} alignItems="center" justifyContent="space-between">
          <Text bold={agoraMesmo} color={agoraMesmo ? 'claude' : undefined} wrap="truncate-end">{`${agoraMesmo ? '▸ ' : ''}${nomeDe(arquivo.caminho)}`}</Text>
          <Box gap={1} alignItems="center" flexShrink={0}>
            <Text size="footnote" dimColor tabular>{resumoDoArquivo(arquivo)}</Text>
            {arquivo.diff === '' ? null : <Button key={`arquivo-${arquivo.caminho}`} label={aberto === arquivo.caminho ? 'Fechar' : 'Ver'} onPress={() => abrirArquivo($, arquivo.caminho)} />}
          </Box>
        </Box>
        {aberto !== arquivo.caminho || arquivo.diff === '' ? null : (
          <Box flexDirection="column" borderStyle="round" borderColor="promptBorder" paddingX={1}>
            <Code source={arquivo.diff} format="diff" path={arquivo.caminho} wrap="wrap" />
            {arquivo.faltou === 0 ? null : <Text size="footnote" dimColor>{`e mais ${contarLinhas(arquivo.faltou)}`}</Text>}
          </Box>
        )}
      </Box>
    )
  }
  const pastaDeArquivos = ({ pasta, arquivos: daqui }: { pasta: string; arquivos: Arquivo[] }) => (
    <Box flexDirection="column" gap={1}>
      {pasta === '' ? null : <Text size="footnote" dimColor>{`${pasta}/`}</Text>}
      <Box flexDirection="column" gap={1} paddingLeft={pasta === '' ? 0 : 1}>
        {daqui.map(linhaDoArquivo)}
      </Box>
    </Box>
  )

  const secao = <T,>(titulo: string, itens: readonly T[], cartao: (item: T) => any) =>
    itens.length === 0 ? null : (
      <Box flexDirection="column" gap={1}>
        <Text dimColor>{titulo}</Text>
        {itens.map(cartao)}
      </Box>
    )

  return (
    <Box flexDirection="column" gap={2}>
      <Box flexDirection="column" gap={1}>
        <Text dimColor>Nesta conversa</Text>
        {principal === undefined ? <Text>Nenhuma tarefa ainda. Quando você pedir algo, o Pintinho começa a andar.</Text> : tarefa(principal, escritas[''])}
      </Box>
      {secao('Arquivos desta tarefa', porPasta(arquivos, raiz), pastaDeArquivos)}
      {secao('Agentes trabalhando', lista.filter(emAtividade), cartaoDoAgente)}
      {secao('Agentes que já encerraram', lista.filter(agente => !emAtividade(agente)).reverse(), cartaoDoAgente)}
      {portaria}
      {funcoes}
    </Box>
  )
}
