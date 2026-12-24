import type { EngineInterface, RenderInput } from 'claude-code'

import type { Agente, Andamento, Arquivo, Escrita, EstadoDaConversa, LimiteNaFaixa, Passo, Vizinha } from '../types'
import { CENAS, duracao, emAtividade, lerAgentes, situacao } from './agentes'
import { abrirArquivo, lerAoVivo } from './aovivo'
import { abrirAreia } from './areia-painel'
import { testarAviso } from './avisos'
import { nomeDe, porPasta } from './codigo'
import { ALTURA_FILHOTE, ALTURA_TRILHA, filhote, LARGURA_FILHOTE, LARGURA_TRILHA, trilha } from './gatos'
import type { Cena, Passeio } from './gatos'
import { contarPassos, porcento } from './passos'
import { desenharPortaria } from './portaria'
import { chamarVizinhas, lerProgresso, lerVizinhas, SEM_NOTICIAS_MS } from './progresso'
import { desenharRacao } from './racao'
import { estaMudo, lerVolume, mudarVolume, ouvirMiados, silenciar } from './sons'

const PASSEIOS: Record<EstadoDaConversa, Passeio> = { trabalhando: 'andando', esperando: 'esperando', terminou: 'chegou' }
const CENAS_DE_VIZINHA: Record<EstadoDaConversa, Cena> = { trabalhando: 'trabalhando', esperando: 'esperando', terminou: 'terminou' }
const ORDEM: Record<EstadoDaConversa, number> = { esperando: 0, trabalhando: 1, terminou: 2 }
const MARCAS: Record<Passo['estado'], string> = { feito: '✓', agora: '▸', depois: '○' }
const TAMANHO = { width: LARGURA_FILHOTE, height: ALTURA_FILHOTE }

const quantos = (conta: { feitos: number; total: number }) => (conta.total === 0 ? 'sem lista de passos' : `${porcento(conta)}% · ${conta.feitos} de ${conta.total} passos`)
// Cada conversa fica sempre com o mesmo filhote.
const pelagemDe = (id: string) => [...id].reduce((soma, letra) => soma + letra.charCodeAt(0), 0)

const contarLinhas = (n: number) => (n === 1 ? '1 linha' : `${n} linhas`)
const fraseDaEscrita = ({ tipo, caminho, descricao, linhas }: Escrita) =>
  tipo === 'comando'
    ? `Escrevendo um comando${descricao === '' ? '' : `: ${descricao}`}`
    : `${tipo === 'arquivo' ? 'Escrevendo' : 'Editando'} ${caminho === '' ? 'um arquivo' : nomeDe(caminho)}${linhas === 0 ? '' : ` · ${contarLinhas(linhas)}`}`

const resumoDoArquivo = ({ novo, mais, menos, lido }: Arquivo) =>
  [...(novo ? ['novo'] : []), ...(mais > 0 ? [`+${mais}`] : []), ...(menos > 0 ? [`−${menos}`] : []), ...(lido && mais + menos === 0 && !novo ? ['só leu'] : [])].join(' ')

const situacaoDaVizinha = (v: Vizinha, agora: number) => {
  if (v.estado === 'terminou') return `terminou há ${duracao(agora - v.mudouEm)}`
  if (v.estado === 'esperando') return `esperando você há ${duracao(agora - v.mudouEm)}`

  return agora - v.visto > SEM_NOTICIAS_MS ? `sem notícias há ${duracao(agora - v.visto)}` : quantos(v)
}

/** Pspsps: chama todos os gatos e mostra em que pé está cada tarefa. */
export async function desenharPspsps($: EngineInterface, e: RenderInput<'Pane'>, limites: readonly LimiteNaFaixa[]) {
  const { estado, mudouEm, lacos } = await lerProgresso($)
  const { lista } = await lerAgentes($)
  const outras = [...(await lerVizinhas($))].sort((a, b) => ORDEM[a.estado] - ORDEM[b.estado] || b.mudouEm - a.mudouEm)
  const { escritas, arquivos, aberto } = await lerAoVivo($)
  const raiz = await $.session.root().catch(() => '')
  const mudo = await estaMudo($)
  const volume = await lerVolume($)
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
  const racao = await desenharRacao($, e, limites)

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

  const cartaoDaVizinha = (v: Vizinha) => (
    <Box gap={1} alignItems="center">
      {Svg === null ? null : <Svg source={filhote(pelagemDe(v.id), CENAS_DE_VIZINHA[v.estado])} alt={v.estado} {...TAMANHO} />}
      <Box flexDirection="column" flexShrink={1}>
        <Text bold>{v.lugar}</Text>
        {v.titulo === '' ? null : <Text size="footnote">{v.titulo}</Text>}
        <Text size="footnote" color={v.estado === 'esperando' ? 'warning' : undefined} dimColor={v.estado !== 'esperando'}>
          {`${situacaoDaVizinha(v, agora)}${v.estado === 'trabalhando' && agora - v.visto <= SEM_NOTICIAS_MS ? ` · ${v.agora}` : ''}`}
        </Text>
      </Box>
    </Box>
  )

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
        {racao}
      </Box>
      {secao('Arquivos desta tarefa', porPasta(arquivos, raiz), pastaDeArquivos)}
      {secao('Agentes trabalhando', lista.filter(emAtividade), cartaoDoAgente)}
      {secao('Agentes que já encerraram', lista.filter(agente => !emAtividade(agente)).reverse(), cartaoDoAgente)}
      {portaria}
      {secao('Outras conversas', outras, cartaoDaVizinha)}
      <Box gap={1} flexWrap="wrap">
        <Button key="chamar" label="Atualizar" onPress={() => chamarVizinhas($)} />
        <Button key="areia" label="Caixa de areia" onPress={() => abrirAreia($)} />
        <Button key="testar-avisos" label="Testar avisos" onPress={() => testarAviso($)} />
        <Button key="ouvir-miados" label="Ouvir miados" onPress={() => ouvirMiados($)} />
        <Button
          key="silenciar"
          label={mudo ? 'Voltar a miar' : 'Silenciar miados'}
          onPress={async () => {
            await silenciar($, !mudo)
            $.ui.invalidate('ui.render')
          }}
        />
      </Box>
      <Box gap={1} alignItems="center">
        <Text size="footnote">{`Volume dos miados: ${volume}`}</Text>
        <Button key="volume-menos" label="−" onPress={() => somarVolume($, -10)} />
        <Button key="volume-mais" label="+" onPress={() => somarVolume($, 10)} />
      </Box>
    </Box>
  )
}

async function somarVolume($: EngineInterface, quanto: number) {
  await mudarVolume($, (await lerVolume($)) + quanto)
  $.ui.invalidate('ui.render')
}
