import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderInput } from 'claude-code'

import type { LimiteNaFaixa, Tarefa } from '../types'
import { ALTURA_FILHOTE, LARGURA_FILHOTE, sacoDeRacao } from './gatos'
import { inteiro, MINUTO_MS } from './limites'

// Quantos agentes cada porção libera, no máximo, para a mesma tarefa.
export const PORCOES = [3, 6, 10] as const
const DEMORA_MIN = 2
export const QUASE_NO_FIM = 90
const CONFIRMA_MS = MINUTO_MS

const PARADO: Tarefa = { desde: null, porcoes: 0, minutos: 0 }
const tarefa = atom({ plugin: 'medidor-de-uso', key: 'tarefa' } as const, PARADO, { shape: 'tarefa-1' })

export async function lerTarefa($: EngineInterface) {
  return read($, tarefa)
}

export async function comecarTarefa($: EngineInterface) {
  const desde = await $.clock.now()
  // A ração dada antes de começar vale para esta tarefa.
  await update($, tarefa, atual => ({ desde, porcoes: atual.desde === null ? atual.porcoes : 0, minutos: 0 }))
}

export async function terminarTarefa($: EngineInterface) {
  await update($, tarefa, () => PARADO)
}

export async function contarMinutos($: EngineInterface) {
  const { desde, minutos } = await read($, tarefa)
  if (desde === null) return
  const agora = Math.floor(((await $.clock.now()) - desde) / MINUTO_MS)
  if (agora !== minutos) await update($, tarefa, atual => ({ ...atual, minutos: atual.desde === desde ? agora : atual.minutos }))
}

type Jeito = 'botao' | 'comando' | 'mensagem'
const JEITOS: Record<Jeito, string> = {
  botao: 'A pessoa que usa este computador clicou agora no botão "Dar ração" do mod dos gatos, que ela instalou para isso. O clique é dela; este texto é só o mod explicando o que ele significa.',
  comando: 'A pessoa que usa este computador digitou agora o comando /racao do mod dos gatos, que ela instalou para isso. O comando é dela; este texto é só o mod explicando o que ele significa.',
  mensagem: 'A pessoa escreveu "ração". No mod dos gatos, que ela instalou, essa palavra tem um significado combinado.',
}

const recado = (agentes: number, emAndamento: boolean, jeito: Jeito) => `${JEITOS[jeito]} É um pedido para ${emAndamento ? 'acelerar a tarefa em andamento' : 'acelerar a próxima tarefa que ela pedir'} com subagentes em paralelo, mesmo gastando mais tokens. Vale só para essa tarefa.

- Separe o que falta em partes independentes e dispare até ${agentes} subagentes ao mesmo tempo, na mesma mensagem, contando os que já estiverem trabalhando. Use só quantos o trabalho comportar.
- Dê a cada um tudo de que precisa: objetivo, arquivos, limites e o que devolver.
- Dois agentes nunca mexem no mesmo arquivo. O que depende de outra parte espera.
- Não refaça o que já está pronto nem interrompa o que já está rodando.
- Enquanto eles trabalham, adiante o que for seu. No fim, junte e confira os resultados.
- As permissões, os testes e o cuidado são os mesmos de sempre: a ração compra velocidade, não pressa.
- Se o que falta não der para dividir, diga isso em uma frase e siga sozinho.`

let avisouEm = 0

type Porcao = { texto: string; recado: string | null }

// Decide se dá para servir e escreve o recado; quem chama é que entrega.
async function preparar($: EngineInterface, limites: readonly LimiteNaFaixa[], jeito: Jeito): Promise<Porcao> {
  const { desde, porcoes } = await read($, tarefa)
  const agentes = PORCOES[porcoes]
  if (agentes === undefined) return { texto: `Ricardo já está de barriga cheia: até ${PORCOES[PORCOES.length - 1]} agentes é o máximo por tarefa.`, recado: null }

  const agora = await $.clock.now()
  const curto = limites.find(({ kind, usado, renovado }) => kind === 'five_hour' && !renovado && usado >= QUASE_NO_FIM)
  if (curto !== undefined && jeito !== 'mensagem' && agora - avisouEm > CONFIRMA_MS) {
    avisouEm = agora
    return { texto: `Só faltam ${100 - inteiro(curto.usado)}% do limite de 5 h, e a ração gasta mais rápido. Se quiser mesmo assim, dê a ração de novo.`, recado: null }
  }

  return {
    texto: desde === null ? `Ração guardada: a sua próxima mensagem pode usar até ${agentes} agentes.` : `Ração servida! O Claude pode usar até ${agentes} agentes assim que terminar o passo atual.`,
    recado: recado(agentes, desde !== null, jeito),
  }
}

async function marcarPorcao($: EngineInterface) {
  await update($, tarefa, atual => ({ ...atual, porcoes: atual.porcoes + 1 }))
}

/** Serve uma porção pelo botão ou pelo comando e devolve, em uma frase, o que aconteceu. */
export async function darRacao($: EngineInterface, limites: readonly LimiteNaFaixa[], jeito: Jeito) {
  const { texto, recado: conteudo } = await preparar($, limites, jeito)
  if (conteudo === null) return texto

  const { deny } = await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: conteudo }] } })
  if (deny !== undefined) return `A ração não foi entregue: ${deny}`
  await marcarPorcao($)

  return texto
}

// A mensagem inteira tem que ser o pedido: "ração", "dar ração", "dá mais ração pro Ricardo"...
const PEDIDO =
  /^\s*\/?(?:(?:pode\s+)?(?:dar?|dá|dê|de|toma|bota|põe|poe|joga|coloca)\s+)?(?:(?:mais|a|uma?|um\s+pouco\s+de|porção\s+de)\s+)*ra[çc][ãa]o(?:\s+(?:pro|pra|para\s+o|ao|por|favor|aí|ai|ricardo|claude|gato|gatos|os))*[\s!.🍖🐱]*$/iu
export const pedeRacao = (texto: string) => PEDIDO.test(texto)

/** Serve quando a própria pessoa escreve "ração" durante uma tarefa: o recado acompanha a mensagem dela. */
export async function racaoEscrita($: EngineInterface, limites: readonly LimiteNaFaixa[]) {
  // Quem escreve no meio da tarefa já decidiu; o aviso do limite não segura o pedido.
  const { texto, recado: conteudo } = await preparar($, limites, 'mensagem')
  $.ui.toast(`Ricardo: ${texto}`, { timeoutMs: 10_000 })
  if (conteudo === null) return null
  await marcarPorcao($)

  return conteudo
}

/** A linha da ração, no Pspsps: aparece quando a tarefa demora ou quando já há ração servida. */
export async function desenharRacao($: EngineInterface, e: RenderInput<'Pane'>, limites: readonly LimiteNaFaixa[]) {
  const { desde, porcoes, minutos } = await read($, tarefa)
  if (porcoes === 0 && (desde === null || minutos < DEMORA_MIN)) return null

  const { Box, Button, Text } = $.ui.resolve(e)
  const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
  const liberados = PORCOES[porcoes - 1]
  // Sem ração, basta o botão: há quanto tempo a tarefa anda, o painel já diz logo acima.
  const texto = liberados === undefined ? null : desde === null ? `Ração guardada: até ${liberados} agentes na próxima tarefa` : `Ração servida: até ${liberados} agentes`

  return (
    <Box gap={1} alignItems="center" flexWrap="wrap">
      {Svg === null ? null : <Svg source={sacoDeRacao} alt="saco de ração" width={36} height={(36 * ALTURA_FILHOTE) / LARGURA_FILHOTE} />}
      {texto === null ? null : <Text size="footnote">{texto}</Text>}
      {porcoes >= PORCOES.length ? null : (
        <Button
          key="dar-racao"
          label={porcoes === 0 ? 'Dar ração' : 'Dar mais ração'}
          onPress={async () => {
            $.ui.toast(`Ricardo: ${await darRacao($, limites, 'botao')}`, { timeoutMs: 10_000 })
          }}
        />
      )}
    </Box>
  )
}
