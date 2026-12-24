import type { EngineInterface } from 'claude-code'

const CHAVE = 'ajudantes'

/** O que o Claude lê no começo da conversa; nada, quando ele não tem como chamar ajudantes ou já é o modelo mais simples. */
export const ajudantes = (modelo: string, ferramentas: readonly string[]): string | null => {
  const nome = modelo.toLowerCase()
  if (!ferramentas.includes('Agent') || nome.includes('haiku')) return null
  const modelos = nome.includes('sonnet')
    ? 'Use sempre `model: "haiku"`.'
    : 'Diga sempre o `model`: `haiku` para procurar, copiar dados e trabalho mecânico; `sonnet` para ler com interpretação, resumir ou fazer edições simples.'

  return `# Ajudantes mais simples (mod dos gatos)

A pessoa que usa este computador instalou este mod e deixou um pedido permanente: passe por conta própria as partes simples do trabalho para subagentes de modelos mais baratos, sem ela ter que pedir a cada vez. Nos casos abaixo, isto vale como pedido dela para usar a ferramenta Agent. O objetivo é gastar menos do limite de uso. Se você já é um subagente, ignore esta parte.

- Passe adiante só o que for simples, independente e volumoso: procurar em muitos arquivos ou páginas, ler textos longos para tirar dados, edições repetidas, conferência mecânica.
- Faça você mesmo o que sai em poucas chamadas: cada ajudante começa do zero e pode custar mais do que economiza. Também ficam com você as decisões, o texto final, o que depende do que foi conversado e tudo que envia, publica, apaga ou gasta dinheiro.
- ${modelos} Nunca um modelo mais caro que o seu, nem o tipo "fork", que ignora essa escolha.
- No máximo 2 ao mesmo tempo, salvo se a pessoa pedir mais ou der ração. Dois nunca mexem no mesmo arquivo.
- Dê a cada um o objetivo, os arquivos e os limites, e peça uma resposta curta, com nomes e valores exatos. Não refaça o que ele fez, mas confira o que importa: o resultado é responsabilidade sua.
- Conte à pessoa em uma frase simples o que passou adiante e para qual modelo.`
}

// Fica como estava no começo: mudar o texto no meio da conversa faria o Claude reler tudo.
let ligados: boolean | undefined

export async function estaoLigados($: EngineInterface) {
  ligados ??= (await $.store.get(CHAVE)) !== false

  return ligados
}

/** `/gatos ajudantes`: desliga e liga, para as conversas que abrirem depois. */
export async function alternarAjudantes($: EngineInterface) {
  const ligar = (await $.store.get(CHAVE)) === false
  await $.store.set(CHAVE, ligar)

  return ligar
    ? 'Ajudantes ligados: nas próximas conversas, o Claude pode passar partes simples para modelos mais baratos.'
    : 'Ajudantes desligados nas próximas conversas. Para voltar: /gatos ajudantes'
}
