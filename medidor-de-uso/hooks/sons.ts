import type { EngineInterface } from 'claude-code'

const SILENCIO = 'silencio'
const VOLUME = 'volume'
// O volume de sempre é 40. O pico dos arquivos fica em 40% do máximo, então 100 é o mais alto que não distorce.
export const VOLUME_PADRAO = 40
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

export async function lerVolume($: EngineInterface) {
  const guardado = await $.store.get(VOLUME).catch(() => undefined)

  return typeof guardado === 'number' && guardado >= 0 && guardado <= 100 ? guardado : VOLUME_PADRAO
}

let amostra: { cancel: () => void } | undefined

/** Guarda o volume, de 0 a 100, e toca um miado para a pessoa ouvir como ficou. Vários toques seguidos dão uma amostra só. */
export async function mudarVolume($: EngineInterface, pedido: number) {
  const volume = Math.min(100, Math.max(0, Math.round(pedido)))
  await $.store.set(VOLUME, volume)
  amostra?.cancel()
  amostra = $.clock.after(500, () => void tocar($, MIADOS.terminei).catch(() => undefined))

  return volume
}

// O tocador do Windows não tem volume: as amostras do som (16 bits, depois de 44 bytes de cabeçalho) são multiplicadas antes de tocar.
const tocarNoWindows = (arquivo: string, ganho: number) =>
  `$b=[IO.File]::ReadAllBytes('${arquivo}');` +
  `for($i=44;$i+1 -lt $b.Length;$i+=2){$v=[int][Math]::Max(-32768,[Math]::Min(32767,[BitConverter]::ToInt16($b,$i)*${ganho}));$b[$i]=$v -band 255;$b[$i+1]=($v -shr 8) -band 255};` +
  `(New-Object System.Media.SoundPlayer (New-Object IO.MemoryStream(,$b))).PlaySync()`

// No Windows, o app pode receber o som e não tocar, sem avisar; por isso lá quem toca é o próprio sistema.
async function tocar($: EngineInterface, asset: string) {
  const ganho = (await lerVolume($)) / VOLUME_PADRAO
  if (ganho === 0) return
  if ((await $.env.get('OS')) !== 'Windows_NT') {
    await $.audio.play({ asset }, { gain: ganho })
    return
  }
  // O PowerShell também trata os apóstrofos curvos como aspas simples; todos precisam ser dobrados.
  const arquivo = `${$.plugin.root}/${asset}`.replace(/['\u2018\u2019\u201A\u201B]/g, '$&$&')
  await $.process.run(
    ['powershell.exe', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', tocarNoWindows(arquivo, ganho)],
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
