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

declare module 'claude-code' {
  interface PluginState {
    'medidor-de-uso': { uso: Shaped<Uso | null>; agentes: Shaped<Agentes> }
  }
}
