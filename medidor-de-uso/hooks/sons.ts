import type { EngineInterface } from 'claude-code'

const SILENCIO = 'silencio'
// Pintinho mia quando a tarefa termina; Ricardo, mais insistente, quando precisa da pessoa.
const MIADOS = { terminei: 'sons/terminei.wav', preciso: 'sons/preciso.wav' } as const
// Um pedido pode chegar por dois caminhos quase juntos; um miado basta.
const INTERVALO_MS = 3000

let ultimo = 0

// A escolha vale para todas as conversas.
export async function estaMudo($: EngineInterface) {
  return (await $.store.get(SILENCIO).catch(() => undefined)) === true
}

export async function silenciar($: EngineInterface, mudo: boolean) {
  await $.store.set(SILENCIO, mudo)
}

// No Windows, o app pode receber o som e não tocar, sem avisar; por isso lá quem toca é o próprio sistema.
async function tocar($: EngineInterface, asset: string) {
  if ((await $.env.get('OS')) !== 'Windows_NT') {
    await $.audio.play({ asset })
    return
  }
  // O PowerShell também trata os apóstrofos curvos como aspas simples; todos precisam ser dobrados.
  const arquivo = `${$.plugin.root}/${asset}`.replace(/['\u2018\u2019\u201A\u201B]/g, '$&$&')
  await $.process.run(
    ['powershell.exe', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', `(New-Object System.Media.SoundPlayer '${arquivo}').PlaySync()`],
    { timeoutMs: 15_000 },
  )
}

export async function miar($: EngineInterface, qual: keyof typeof MIADOS) {
  const agora = await $.clock.now()
  if (agora - ultimo < INTERVALO_MS) return
  ultimo = agora
  if (!(await estaMudo($))) await tocar($, MIADOS[qual])
}

export async function ouvirMiados($: EngineInterface) {
  await tocar($, MIADOS.terminei)
  await tocar($, MIADOS.preciso)
}
