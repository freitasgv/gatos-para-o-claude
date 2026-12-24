/** Uma leitura de limite: `lidoEm` diz quando chegou, para valer sempre a mais nova. */
export type Limite = { kind: string; usado: number; renovaEm: number | null; lidoEm: number }
/** `renovado`: a data de renovação já passou. `antigo`: a leitura tem mais de meia hora. */
export type LimiteNaFaixa = Limite & { renovado: boolean; antigo: boolean }
/** Minutos que a conversa ainda fica em cache; 0 quando já esfriou. */
export type Calor = { restam: number; esfriando: boolean }
export type Uso = { conversa: number | null; calor: Calor | null; limites: LimiteNaFaixa[] }

export type EstadoDoAgente = 'trabalhando' | 'esperando' | 'terminou' | 'falhou' | 'interrompido'
export type Agente = {
  id: string
  tarefa: string
  tipo: string
  estado: EstadoDoAgente
  fazendo: string
  comecou: number
  acabou: number | null
  tokens: number
  pelagem: number
}
export type Agentes = { lista: Agente[]; vistoEm: number }

/** A tarefa em andamento: `desde` é nulo quando não há nenhuma; `porcoes` conta a ração já dada. */
export type Tarefa = { desde: number | null; porcoes: number; minutos: number }

export type Passo = { id?: string; texto: string; estado: 'feito' | 'agora' | 'depois' }
/** O que um laço (a conversa ou um agente) está fazendo: os passos da lista dele e a ação deste instante. */
export type Andamento = { titulo: string; passos: Passo[]; agora: string; desde: number }
export type EstadoDaConversa = 'trabalhando' | 'esperando' | 'terminou'
/** `lacos['']` é a conversa; os outros são os agentes, pelo id. */
export type Progresso = { estado: EstadoDaConversa; mudouEm: number; lacos: Record<string, Andamento> }
/** O resumo que cada conversa deixa no arquivo dividido, para as outras verem. */
export type Vizinha = { id: string; lugar: string; titulo: string; feitos: number; total: number; agora: string; estado: EstadoDaConversa; mudouEm: number; visto: number }

/** Uma saída de ferramenta que pode ir para a caixa de areia. `motivo` nulo: só sai se a pessoa marcar. */
export type Bloco = { id: string; frase: string; tokens: number; motivo: string | null; turno: number; pedido: string }
export type Areia = { blocos: Bloco[]; escolhas: Record<string, boolean>; protegidos: number; limpeza: { quantos: number; tokens: number } | null }

/** O que está sendo escrito agora: as últimas linhas do arquivo, da edição ou do comando. */
export type Escrita = { id: string; tipo: 'arquivo' | 'edicao' | 'comando'; caminho: string; descricao: string; codigo: string; linhas: number; primeira: number }
/** Um arquivo em que a tarefa mexeu. `diff` é a última mudança; `faltou`, as linhas dela que não couberam. */
export type Arquivo = { caminho: string; lido: boolean; novo: boolean; mais: number; menos: number; diff: string; faltou: number }
/** `escritas['']` é a conversa; as outras são dos agentes, pelo id. */
export type AoVivo = { escritas: Record<string, Escrita>; arquivos: Arquivo[]; aberto: string | null }

/** A pergunta do Pintinho. `perguntouPor`: a hora em que a conversa esfriou da última vez que ele perguntou. */
export type Porta = { cartao: { desde: number; tokens: number } | null; perguntouPor: number | null }
/** Espera um clique no cartão que apareceu em `desde`, por no máximo `ms`. */
export type Espera = { clique: (e: { desde: number; ms: number }) => Promise<void> }

/** Onde uma conversa parou. `claude`: o resumo dele, se foi pedido; `iaPedir`: a mensagem que ela não chegou a mandar; `acordou`: quando entrou em outra conversa. */
export type Bilhete = {
  id: string
  quando: number
  titulo: string
  lugar: string
  pedido: string
  iaPedir: string
  feitos: string[]
  faltam: string[]
  arquivos: string[]
  pasta: string
  claude: string | null
  acordou: number | null
}
/** `oferta`: o bilhete mostrado em uma conversa nova. `segurando`: desde quando a primeira mensagem espera a resposta a ela. `acordar`: o que vai junto da próxima mensagem. */
export type Mimir = {
  conversa: string
  fase: 'nada' | 'convite' | 'perguntar' | 'espera' | 'completando' | 'guardado' | 'falhou'
  aviso: string
  oferta: { id: string; titulo: string; quando: number } | null
  segurando: number | null
  acordar: string | null
  guardados: Bilhete[]
}

/** Um pedido de permissão que já se resolveu. `conferido`: alguém, ou o modo automático, olhou antes. */
export type Pedido = { quando: number; como: 'direto' | 'conferido' | 'barrado'; oque: string }
/** O que passou pela porta nesta tarefa. */
export type Porteiro = { direto: number; conferido: number; barrado: number; recentes: Pedido[] }

declare module 'claude-code' {
  interface EngineInterface {
    espera: Espera
  }
  interface PluginState {
    'medidor-de-uso': { uso: Shaped<Uso | null>; agentes: Shaped<Agentes>; tarefa: Shaped<Tarefa>; progresso: Shaped<Progresso>; vizinhas: Shaped<Vizinha[]>; areia: Shaped<Areia>; painelFechado: Shaped<boolean>; aoVivo: Shaped<AoVivo>; porta: Shaped<Porta>; mimir: Shaped<Mimir>; porteiro: Shaped<Porteiro> }
  }
}
