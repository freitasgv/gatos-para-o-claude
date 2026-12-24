// Pintinho, Ricardo e Cadu. `usado` vai de 0 a 100 e muda a pose, a cara e o objeto de cada um.

export const LARGURA = 64
export const ALTURA = 48

const LINHA = '#6E5C50'
const BRANCO = '#FCFAF5'
const TINTA = '#2A1D18'
const ROMA = '#A8475F'
const OURO = '#B79A6C'

const ESTILO = `<style>
.olhos{animation:piscar 5s infinite;transform-box:fill-box;transform-origin:center}
.braco{animation:tapinha 2.6s ease-in-out infinite;transform-origin:29px 31px}
.calmo{--t:6s}.aflito{--t:4s}.bravo{--t:2.4s}
.bate{animation:bater var(--t) ease-in-out infinite}
.soca{animation:socar var(--t) ease-in-out infinite;transform-origin:26px 28px}
.treme{animation:tremer var(--t) linear infinite;transform-origin:32px 46px}
.impacto{animation:impacto var(--t) linear infinite}
.ta1{animation:ta1 var(--t) linear infinite}
.ta2{animation:ta2 var(--t) linear infinite}
.abre{animation:abrir var(--t) linear infinite}
.fecha{animation:fechar var(--t) linear infinite}
.miau{animation:miar var(--t) ease-out infinite}
.rabo{animation:balancar 4s ease-in-out infinite;transform-box:fill-box}
.respira{animation:respirar 4s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
.gota{animation:pingar 3s ease-in infinite}
.z{animation:subir 4s ease-in-out infinite}
.z2{animation-delay:-2s}
.neve{animation:nevar 5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.joga{animation:jogar 1.1s linear infinite}
.joga2{animation-delay:-.55s}
.cai{animation:cair 1.3s linear infinite}
.cai2{animation-delay:-.45s}
.cai3{animation-delay:-.9s}
.digita{animation:digitar .9s ease-in-out infinite}
.digita2{animation-delay:-.45s}
.brilha{animation:brilhar 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes nevar{0%,100%{transform:translateY(-1px) rotate(-12deg)}50%{transform:translateY(1.5px) rotate(18deg)}}
@keyframes quicar{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}
@keyframes jogar{0%{transform:translate(0,0);opacity:0}12%{opacity:1}35%{transform:translate(-6px,-8px)}60%{transform:translate(-11px,-8.6px);opacity:1}88%{transform:translate(-16px,-1px);opacity:1}100%{transform:translate(-17px,2px);opacity:0}}
@keyframes cair{0%{transform:translateY(0);opacity:0}15%{opacity:1}80%{opacity:1}100%{transform:translateY(27px);opacity:0}}
@keyframes digitar{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes brilhar{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.8);opacity:.7}}
@keyframes piscar{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes tapinha{0%,50%,100%{transform:rotate(0)}65%{transform:rotate(-7deg)}78%{transform:rotate(3deg)}88%{transform:rotate(-3deg)}}
@keyframes bater{0%,16%,100%{transform:translateY(0)}4%,12%{transform:translateY(-3.4px) rotate(2deg)}8%{transform:translateY(0)}}
@keyframes socar{0%,8%,18%,28%,100%{transform:rotate(0)}4%,13%,23%{transform:rotate(24deg)}}
@keyframes tremer{0%,7%,12%,17%,22%,100%{transform:rotate(0)}8.5%,18.5%{transform:rotate(-1.4deg)}10.5%,20.5%{transform:rotate(.9deg)}}
@keyframes impacto{0%,7%{opacity:0}8%,12%{opacity:1}14%,17%{opacity:0}18%,23%{opacity:1}30%,100%{opacity:0}}
@keyframes ta1{0%,7%{opacity:0}8%,40%{opacity:1}48%,100%{opacity:0}}
@keyframes ta2{0%,17%{opacity:0}18%,44%{opacity:1}52%,100%{opacity:0}}
@keyframes abrir{0%,33%{opacity:0}34%,58%{opacity:1}59%,100%{opacity:0}}
@keyframes fechar{0%,33%{opacity:1}34%,58%{opacity:0}59%,100%{opacity:1}}
@keyframes miar{0%,33%{opacity:0;transform:translateY(2px)}40%,60%{opacity:1;transform:translateY(0)}72%,100%{opacity:0;transform:translateY(-2px)}}
@keyframes balancar{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}
@keyframes respirar{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.035)}}
@keyframes pingar{0%,20%{opacity:1;transform:translateY(0)}90%,100%{opacity:0;transform:translateY(4px)}}
@keyframes subir{0%{opacity:0;transform:translateY(2px)}50%{opacity:1}100%{opacity:0;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`

const svg = (corpo: string, largura = LARGURA, altura = ALTURA) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" width="${largura}" height="${altura}" stroke-linecap="round" stroke-linejoin="round">${ESTILO}${corpo}</svg>`

const nivel = (usado: number) => Math.min(100, Math.max(0, usado)) / 100
const n1 = (n: number) => n.toFixed(1)
const traco = (d: string, cor = TINTA, largura = 1.5) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}"/>`

// Cabeça com centro em 0,0. Tudo que é mancha fica recortado dentro dela.
const CABECA = 'M-12.8 1C-12.8 -6.4 -8 -9.6 0 -9.6S12.8 -6.4 12.8 1C12.8 7 7 9.6 0 9.6S-12.8 7 -12.8 1Z'
// O mesmo contorno, aberto no queixo para o branco do focinho emendar no peito.
const CABECA_ABERTA = 'M5.8 8.9C9.9 7.8 12.8 5.2 12.8 1C12.8 -6.4 8 -9.6 0 -9.6S-12.8 -6.4 -12.8 1C-12.8 5.6 -9.4 8.2 -4.6 9.2'
const ORELHA = 'M-11.9 -2L-11.8 -13.2Q-11.4 -14.8 -9.9 -13.9L-2.6 -8.6Z'
const DENTRO = 'M-10.4 -5.4L-10.3 -11.2L-6 -8.2Z'
const espelhado = (d: string) => `${d}<g transform="scale(-1 1)">${d}</g>`

type Olhos = 'abertos' | 'felizes' | 'baixos' | 'fechados' | 'aflitos' | 'ofendidos'
type Boca = 'sorriso' | 'aberta' | 'lingua' | 'calma' | 'triste' | 'reta' | 'miado' | 'grito'

const olho = (tipo: Olhos, iris: string | null, pelo: string) => {
  const aberto =
    iris === null
      ? `<circle cx="-5.2" cy="1" r="2" fill="${TINTA}"/><circle cx="-5.8" cy=".3" r=".65" fill="#fff"/>`
      : `<circle cx="-5.2" cy="1" r="2.4" fill="${iris}" stroke="${TINTA}" stroke-width=".8"/><ellipse cx="-5.2" cy="1" rx="1.1" ry="1.7" fill="${TINTA}"/>`

  if (tipo === 'felizes') return traco('M-7.4 1.8Q-5.2 -1.2 -3 1.8', TINTA, 1.6)
  if (tipo === 'fechados') return traco('M-7.4 .8Q-5.2 2.9 -3 .8', TINTA, 1.6)
  if (tipo === 'aflitos') return aberto + traco('M-7.8 -2.1L-4.4 -3.7', TINTA, 1.2)
  if (tipo === 'baixos') return `${aberto}<path d="M-8.2 1.1V-2.2H-2.2V1.1Z" fill="${pelo}"/>${traco('M-7.7 1H-2.7', TINTA, 1.4)}`
  if (tipo === 'ofendidos') return `${aberto}<path d="M-8.4 -.7L-8 -2.6H-2.2V1.3Z" fill="${pelo}"/>${traco('M-8 -.9L-2.6 1', TINTA, 1.6)}`
  return aberto
}

const BOCAS: Record<Boca, string> = {
  sorriso: traco('M-3 4.8Q-1.5 7 0 4.9Q1.5 7 3 4.8', TINTA, 1.2),
  aberta: `<path d="M-1.9 5.8Q0 10 1.9 5.8Z" fill="#B5485A" stroke="${TINTA}" stroke-width=".9"/>${traco('M-3 4.8Q-1.5 6.8 0 4.9Q1.5 6.8 3 4.8', TINTA, 1.2)}`,
  lingua: `<path d="M.5 5.6Q.8 8.8 2.2 8.5Q3.6 8.2 2.9 5.3Z" fill="#E48792" stroke="${TINTA}" stroke-width=".8"/>${traco('M-3 4.8Q-1.5 6.8 0 4.9Q1.5 6.8 3 4.8', TINTA, 1.2)}`,
  calma: traco('M-2.2 5.2Q-1.1 6.4 0 5.1Q1.1 6.4 2.2 5.2', TINTA, 1.1),
  triste: traco('M-2.3 6.9Q0 4.9 2.3 6.9', TINTA, 1.2),
  reta: traco('M-2.4 6.3H2.4', TINTA, 1.3),
  miado: `<ellipse cy="6.7" rx="2" ry="2.3" fill="${TINTA}"/><ellipse cy="8" rx="1.2" ry=".8" fill="#E48792"/>`,
  grito: `<path d="M0 5C-2 5 -3.4 6.4 -3.4 8.8H3.4C3.4 6.4 2 5 0 5Z" fill="${TINTA}" stroke="${TINTA}" stroke-width=".8"/><path d="M-2.4 6.1H-1.2L-1.8 7.4ZM2.4 6.1H1.2L1.8 7.4Z" fill="#fff"/><path d="M-2 8.7Q0 6.9 2 8.7Z" fill="#E48792"/>`,
}

type Cara = { orelha: string; dentro: string; manchas: string; iris: string | null; pelo: string }

const cabeca = (cara: Cara, x: number, y: number, giro: number, olhos: Olhos, boca: Boca | readonly [Boca, Boca], porCima = '', contorno = CABECA) => {
  const lados = olho(olhos, cara.iris, cara.pelo)
  const animados = olhos === 'fechados' || olhos === 'felizes' ? '' : ' class="olhos"'

  return (
    `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${giro})">` +
    espelhado(`<path d="${ORELHA}" fill="${cara.orelha}" stroke="${LINHA}" stroke-width="1.3"/><path d="${DENTRO}" fill="${cara.dentro}"/>`) +
    `<clipPath id="cabeca"><path d="${CABECA}"/></clipPath><path d="${CABECA}" fill="${BRANCO}"/>` +
    `<g clip-path="url(#cabeca)">${cara.manchas}</g>` +
    (contorno === CABECA ? '' : traco('M-3.6 9.3Q.6 10 4.8 9.1', BRANCO, 1.2)) +
    `<path d="${contorno}" fill="none" stroke="${LINHA}" stroke-width="1.3"/>` +
    espelhado(traco('M-9.8 4.6L-15 3.8M-9.6 6L-14.4 7', LINHA, 0.7)) +
    `<g${animados}>${espelhado(lados)}</g>` +
    `<path d="M-1.4 2.6H1.4L0 4.2Z" fill="#DE8B90" stroke="#DE8B90" stroke-width=".8"/>` +
    (typeof boca === 'string' ? BOCAS[boca] : `<g class="fecha" opacity="0">${BOCAS[boca[0]]}</g><g class="abre">${BOCAS[boca[1]]}</g>`) +
    porCima +
    '</g>'
  )
}

// Branco, com duas manchas laranja na testa e orelhas rosadas.
const PINTINHO: Cara = {
  orelha: '#FBEDE3',
  dentro: '#EFB3AE',
  iris: null,
  pelo: BRANCO,
  manchas: `<path d="M-8 -11V-8C-8 -4.4 -7 -2.3 -4.9 -2.3C-3 -2.3 -2.5 -4.6 -2.6 -8V-11Z" fill="#D7954F"/><path d="M1.5 -11V-9C1.7 -5.6 3.2 -2 5.3 -2C7 -2 8.2 -5.4 8.4 -9V-11Z" fill="#D7954F"/>`,
}

// Máscara laranja com listras, focinho branco em V e "bigodinho" laranja ao lado do nariz.
const RICARDO: Cara = {
  orelha: '#D08A43',
  dentro: '#EDB9A2',
  iris: '#E9C26B',
  pelo: '#D08A43',
  manchas:
    `<rect x="-14" y="-11" width="28" height="22" fill="#D08A43"/>` +
    `<path d="M0 -4.8C.9 -1.6 2 .4 5.4 2.6C8.8 4 9.8 7 9.4 11H-9.4C-9.8 7 -8.8 4 -5.4 2.6C-2 .4 -.9 -1.6 0 -4.8Z" fill="${BRANCO}"/>` +
    `<ellipse cx="-3.9" cy="4.5" rx="2.1" ry="1.3" fill="#C27A35"/><ellipse cx="3.6" cy="4.2" rx="1.3" ry="1" fill="#C27A35"/>` +
    traco('M-4.4 -9.4L-3.6 -6M0 -9.6V-6.8M4.4 -9.4L3.6 -6M-12.6 1.6L-9.8 2M12.6 1.6L9.8 2', '#A2602A', 1.3),
}

// Máscara rajada cinza e castanha, focinho branco em V e olhos esverdeados.
const CADU: Cara = {
  orelha: '#8A7462',
  dentro: '#D9B5A6',
  iris: '#C9C67C',
  pelo: '#8A7462',
  manchas:
    `<rect x="-14" y="-11" width="28" height="22" fill="#8A7462"/><path d="M-9 -11H9L6 -3.6H-6Z" fill="#6C6058"/>` +
    `<path d="M0 -6.4C.8 -2.4 1.5 .8 4 3C7.6 4.6 9.6 6.6 9.4 11H-9.4C-9.6 6.6 -7.6 4.6 -4 3C-1.5 .8 -.8 -2.4 0 -6.4Z" fill="${BRANCO}"/>` +
    traco('M-5.6 -9.2L-4.4 -4.6M-2.4 -9.6L-2 -6M2.4 -9.6L2 -6M5.6 -9.2L4.4 -4.6M-12.8 -.6L-9.6 .6M12.8 -.6L9.6 .6M-12.4 2.8L-9.6 3M12.4 2.8L9.6 3', '#3A302A', 1.3),
}

const rabo = (d: string, cor: string, aneis: string, origem: string, ponta = '', w = 4) =>
  `<g class="rabo" style="transform-origin:${origem}">${traco(d, LINHA, w + 2.4)}${traco(d, cor, w)}<path d="${d}" fill="none" stroke="${aneis}" stroke-width="${w}" stroke-linecap="butt" stroke-dasharray="1.6 2.8" stroke-dashoffset="-6"/>${ponta}</g>`

const pata = (x: number, y: number, cor = BRANCO) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.3" fill="${cor}" stroke="${LINHA}" stroke-width="1.1"/>`

const recorte = (id: string, d: string, dentro: string) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${dentro}</g>`

const suor = (x: number, y: number) =>
  `<path class="gota" d="M${x} ${y}q2.8 3.8 0 5.4q-2.8 -1.6 0 -5.4z" fill="#7FB4D6" stroke="${BRANCO}" stroke-width=".7"/>`

const zzz = (x: number, y: number) =>
  `<path class="z" d="M${x} ${y}h3.4l-3.4 4h3.4" fill="none" stroke="${OURO}" stroke-width="1.5"/><path class="z z2" d="M${x + 6} ${y - 5}h4.4l-4.4 5h4.4" fill="none" stroke="${OURO}" stroke-width="1.6"/>`

// A partir de quanto uso cada gato muda de pose. O Ricardo começa a pedir comida bem antes.
type Limiares = readonly [number, number, number]
const PADRAO: Limiares = [45, 70, 90]
const PIDAO: Limiares = [30, 70, 90]
const fase = (usado: number, [a, b, c] = PADRAO) => (usado >= c ? 3 : usado >= b ? 2 : usado >= a ? 1 : 0)
const escolher = <T>(usado: number, opcoes: readonly [T, T, T, T], limiares = PADRAO): T => opcoes[fase(usado, limiares)] as T

// Conversa: o novelo desenrola e o fio vai se enrolando no Pintinho.
const LARANJA = '#D7954F'
const linha = (d: string, largura = 1.3) => traco(d, LINHA, largura)
const cheio = (d: string, aberto = d) => `<path d="${d}Z" fill="${BRANCO}"/>${linha(aberto)}`
const volta = (y: number) => traco(`M10 ${y}Q23 ${n1(y + 1.6)} 36 ${n1(y - 0.4)}`, ROMA, 1.4)
const dedos = (...xs: number[]) => linha(xs.map(x => `M${x} 44.5V45.8`).join(''), 0.8)
const almofadinha = (x: number, y: number) =>
  `<g fill="#EFA9AE"><ellipse cx="${x}" cy="${y}" rx="1.4" ry="1.1"/><circle cx="${n1(x - 0.6)}" cy="${n1(y - 1.7)}" r=".55"/><circle cx="${n1(x + 0.8)}" cy="${n1(y - 1.7)}" r=".55"/><circle cx="${n1(x + 1.9)}" cy="${n1(y - 0.7)}" r=".55"/></g>`

const corpoDoPintinho = (usado: number, voltas: number) => {
  const mancha = `<ellipse cx="13" cy="37.4" rx="4.4" ry="4.4" fill="${LARANJA}"/>`
  const pes = (d: string) => cheio(d)

  if (fase(usado) < 2) {
    const corpo = 'M17.4 26C16.4 31.4 11.8 33 11.8 38.4C11.8 41.4 12.4 43.2 13.4 45H29.6C30.6 42 31 39 30.7 35.4'
    const fios = Array.from({ length: voltas }, (_, i) => volta(43.6 - i * 3)).join('')
    const base = pes(fase(usado) === 0 ? 'M28 45.3H31.4Q33 45.2 32.8 43.6Q32.2 40.4 30.8 38.4' : 'M28 45.3H31.6Q33.2 45.2 32.8 43.8Q32.4 42.6 30.4 42.2') + `<path d="${corpo}L30 26Z" fill="${BRANCO}"/>${recorte('corpo', `${corpo}L30 26Z`, mancha + fios)}${linha(corpo)}`

    // O braço sai do ombro em um traço só, sem emenda.
    return fase(usado) === 0
      ? base +
          linha('M19.6 37Q20 40 21.2 42.4M25.3 36.6Q25.2 40 26.2 42.4') +
          cheio('M16.2 43Q18.2 41.6 20.4 42.2Q22 43 21.9 44.6Q21.6 46.5 19 46.5Q16.2 46.5 15.6 45') +
          cheio('M22.4 43.4Q22 46.5 25 46.5Q28 46.5 27.8 44.2Q27.4 42.8 26.2 42.4') +
          dedos(18.3, 19.9, 24.2, 25.8) +
          `<g class="braco">${cheio('M28.4 26C29.4 28.2 30.2 29 32 29.2C34 29.5 35 28 37.8 28C39.8 28 41.2 29 41.1 30.8C41 32.6 39.4 33.2 37.2 33.3C34.6 33.8 34 35.6 30.7 35.4')}${almofadinha(37.7, 31.4)}</g>`
      : base +
          cheio('M16.2 43Q18.2 41.6 20.4 42.2Q22 43 21.9 44.6Q21.6 46.5 19 46.5Q16.2 46.5 15.6 45') +
          dedos(18.3, 19.9) +
          `<g class="braco">${cheio('M28.4 26C29.6 28.8 31 30 33.6 30.2C36.4 30.3 38 29.6 40 30.2C42 31 42.7 32.6 42.2 34C41.6 35.6 39.8 35.8 38 35.5C36 35.2 34 35.4 31 35.4')}${almofadinha(38.8, 33.7)}` +
          `<path d="M22 31C25 33.4 28.6 33 31.6 34.2C34 35 35.4 36.6 34.9 38.4C34.4 40 32.6 40.2 31 39.2C28.6 37.6 25.4 39.6 20.4 36.6Z" fill="${BRANCO}"/>${linha('M23.8 31.8C26 33.4 28.6 33 31.6 34.2C34 35 35.4 36.6 34.9 38.4C34.4 40 32.6 40.2 31 39.2C28.6 37.6 25.4 39.6 20.4 36.6')}${linha('M32.4 37.2L33 38.6M33.6 36.6L34.2 37.8', 0.8)}</g>` +
          linha('M40 27.4Q42.2 28 43.2 30.2M42.4 26.4Q44 27 44.7 28.4', 0.8)
  }

  if (fase(usado) === 2) {
    const corpo = 'M16.4 27C15.6 31 12 33.6 12 39.4V45H32.6C34.2 39 32.8 32 29.4 27'

    return (
      `<path d="${corpo}Z" fill="${BRANCO}"/>${recorte('corpo', `${corpo}Z`, [29.2, 32.2, 35.2, 38.4, 41.6].map(volta).join(''))}${linha(corpo)}` +
      cheio('M12.4 43.6Q12 45.5 14 45.5H17V42.6Q14 41.8 12.4 43.6') +
      cheio('M32.4 43.2Q33 45.5 31 45.5H28.4V42.6Q31 42 32.4 43.2') +
      cheio('M14.8 36.6Q15.4 40 17 42.6Q15.8 46.5 19 46.5Q22 46.5 21.4 42.6Q20.8 40 20.8 36.6') +
      cheio('M24.4 36.6Q24.4 40 23.9 42.6Q23.2 46.5 26.2 46.5Q29.4 46.5 28.3 42.6Q29.8 40 30.2 36.6') +
      dedos(18.3, 19.9, 25.4, 27)
    )
  }

  const corpo = 'M14 32C12.6 35 12 38 12.2 41Q12.4 44 14.4 45.4H31.6Q34 44 33.7 40.4C33.4 37 32.4 34 30.6 31'

  return (
    `<path d="${corpo}Z" fill="${BRANCO}"/>${recorte('corpo', `${corpo}Z`, [34.8, 37.6, 40.4].map(volta).join('') + traco('M16.8 40Q15 42.4 16.2 45M29.4 40Q31.2 42.4 30 45', ROMA, 1.4))}${linha(corpo)}` +
    cheio('M17 42.6Q18.6 41.2 20.6 41.6Q22.8 42.2 22.6 44.2Q22.2 46.6 19.6 46.6Q17 46.6 16.4 45') +
    cheio('M29.4 42.6Q27.8 41.2 25.8 41.6Q23.6 42.2 23.8 44.2Q24.2 46.6 26.8 46.6Q29.4 46.6 30 45') +
    dedos(20, 21.4, 25, 26.4)
  )
}

// Aparece quando a conversa esfriou: a próxima mensagem vai reler tudo.
const floco = `<g class="neve">${traco('M55.5 5V15M51.2 7.5L59.8 12.5M51.2 12.5L59.8 7.5M54 6.2L55.5 7.6L57 6.2M54 13.8L55.5 12.4L57 13.8', '#6CA3CB', 1.3)}</g>`

const pintinho = (usado: number, esfriou = false) => {
  const n = nivel(usado)
  const r = 10.5 - 6 * n
  const x = 52
  const y = 44.5 - r
  const caido = usado >= 90

  return svg(
    rabo('M14 42.2C8 42 4 38 4.2 33Q4.4 30.6 5.6 29.6', LARANJA, '#F1D3AC', '100% 100%', '', 4.6) +
      corpoDoPintinho(usado, Math.floor(n * 4)) +
      traco(`M${caido ? 33.4 : usado >= 70 ? 32 : 29.6} 42.6Q32.4 41.8 35 43.8T42 45.2T${n1(x - r * 0.4)} 44`, ROMA, 1.4) +
      `<circle cx="${x}" cy="${n1(y)}" r="${n1(r)}" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.1"/>` +
      `<g fill="none" stroke="#DD93A5" stroke-width="1.1"><path d="M${n1(x - r * 0.75)} ${n1(y - r * 0.1)}Q${x} ${n1(y - r * 0.95)} ${n1(x + r * 0.6)} ${n1(y - r * 0.45)}"/><path d="M${n1(x - r * 0.7)} ${n1(y + r * 0.4)}Q${x} ${n1(y - r * 0.45)} ${n1(x + r * 0.8)} ${n1(y + r * 0.05)}"/><path d="M${n1(x - r * 0.35)} ${n1(y + r * 0.75)}Q${n1(x + r * 0.2)} ${n1(y + r * 0.05)} ${n1(x + r * 0.7)} ${n1(y + r * 0.5)}"/></g>` +
      cabeca(
        PINTINHO,
        23,
        caido ? 25 : 18,
        caido ? -9 : 0,
        escolher<Olhos>(usado, ['abertos', 'abertos', 'aflitos', 'fechados']),
        escolher<Boca>(usado, ['aberta', 'sorriso', 'triste', 'calma']),
        usado >= 70 ? traco(`M-12.9 -1Q-4 -8.4 ${caido ? '12.4 -3M-12.4 3.4Q-9 -1 -7.6 -8' : '9.6 -6.8'}`, ROMA, 1.4) : '',
        CABECA_ABERTA,
      ) +
      (usado >= 70 && !caido ? suor(41, 8) : '') +
      (caido ? zzz(39, 16) : '') +
      (esfriou ? floco : ''),
  )
}

/** O Pintinho cochilando, para o bilhete: a pose de quando ele se cansa, sem o novelo. */
export const pintinhoDormindo = svg(
  rabo('M14 42.2C8 42 4 38 4.2 33Q4.4 30.6 5.6 29.6', LARANJA, '#F1D3AC', '100% 100%', '', 4.6) +
    corpoDoPintinho(95, 3) +
    cabeca(PINTINHO, 23, 25, -9, 'fechados', 'calma', '', CABECA_ABERTA) +
    zzz(41, 14),
)

// Limite de 5 h: a ração no pote do Ricardo é o que falta do limite. Muito antes de acabar, ele já bate no pote e mia.
const PELO = '#D08A43'
const LISTRA_LARANJA = '#A2602A'
const letras = (d: string, x: number, y: number, giro: number, escala: number, classe: string) =>
  `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${escala})"><path class="${classe}" d="${d}" fill="none" stroke="${ROMA}" stroke-width="1.5"/></g>`
const TA = 'M0 0H4.2M2.1 0V5.4M4.8 5.4L6.9 0L9 5.4M5.6 3.7H8.2M6.9 -2L8 -3.2M11 0V3.2M11 5.3V5.4'
const MIAU = 'M0 5.4V0L2.2 3.2L4.4 0V5.4M6.8 0V5.4M8.8 5.4L10.8 0L12.8 5.4M9.5 3.7H12.1M14.9 0V3.4Q14.9 5.4 16.8 5.4T18.7 3.4V0'

// Enquanto a ração cai, ele esquece de pedir. O pote continua dizendo a verdade sobre o limite.
const CHUVA = ([['cai', 13.4], ['cai cai2', 50.4], ['cai cai3', 15.8], ['cai cai2', 11.4], ['cai', 48.2]] as const)
  .map(([classe, x], i) => `<g class="${classe}"><circle cx="${x}" cy="${3 + (i % 3) * 3}" r="1.5" fill="#C99A62" stroke="${LINHA}" stroke-width=".7"/></g>`)
  .join('')

const ricardo = (usado: number, comendo = false) => {
  const etapa = comendo ? 0 : fase(usado, PIDAO)
  const resta = 1 - nivel(usado)
  const altura = 9.4 * resta ** 1.3
  const pico = 36 - altura
  const meia = 6 + 7.4 * Math.sqrt(resta)
  const monte = `M${n1(32 - meia)} 36C${n1(32 - meia * 0.7)} ${n1(pico + altura * 0.3)} ${n1(32 - meia * 0.4)} ${n1(pico)} 32 ${n1(pico)}S${n1(32 + meia * 0.7)} ${n1(pico + altura * 0.3)} ${n1(32 + meia)} 36Q32 38.8 ${n1(32 - meia)} 36Z`
  const graos = [[32, 28.4], [28, 30.6], [36, 30.4], [31.6, 32.6], [25.4, 33.8], [38.8, 33.8], [29, 35.6], [35, 35.8]]
    .filter(([gx, gy]) => (gy ?? 0) > pico + 1.6 && Math.abs((gx ?? 0) - 32) < meia - 1.5)
    .map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="1.2"/>`)
    .join('')
  const racao =
    etapa === 3
      ? resta > 0.02
        ? `<g fill="#C99A62"><circle cx="30" cy="36.4" r="1"/><circle cx="33.4" cy="36.9" r="1"/></g>`
        : ''
      : `<path d="${monte}" fill="#9A6A3C" stroke="${LINHA}" stroke-width=".9"/><g fill="#C99A62">${graos}</g>`
  const corpo = 'M24.8 24C24.6 28 23.4 30 23.6 36L30 45.3H54C54.2 36 49 29 41.4 23.6'
  // Pata direita, apoiada na borda.
  const direita = (dx: number, dy: number) =>
    `<g transform="translate(${dx} ${dy})"><path d="M43.4 29.6Q39 28 36.6 30Q35 31.4 35.4 33L42 34.6Z" fill="${PELO}"/>${linha('M42 29.4Q38.4 28.4 36.4 30.2')}<ellipse cx="38.4" cy="32.4" rx="3.1" ry="2.5" fill="${BRANCO}"/>${linha('M36.4 30.2Q34.8 31.8 35.6 33.6Q37 35.2 39.4 34.7Q41.4 34 41.4 32.2')}${linha('M37.2 33L37.5 34.3M38.9 32.9L39.1 34.2', 0.8)}</g>`
  const esquerda = `<g class="soca"><path d="M26 25C22 26.4 18.4 29.6 16.6 32.4L22.6 35L27 31.4Z" fill="${PELO}"/>${traco('M21.6 28.2L23.4 29.4M19.6 30L21.6 31.4', LISTRA_LARANJA, 1.3)}<ellipse cx="19.5" cy="33.9" rx="3.4" ry="2.6" fill="${BRANCO}"/>${linha('M25.4 25.2C21.6 26.6 18 29.6 16.4 32.4C15.6 34.4 16.8 36.2 19 36.5C21.4 36.7 22.8 35.6 23.2 33.8Q24.6 32 26.8 31.4')}${linha('M18.2 34.6L18.5 36M20 34.5L20.3 35.9', 0.8)}</g>`

  return svg(
    `<g class="${['calmo', 'calmo', 'aflito', 'bravo'][etapa]}">` +
      rabo('M52 43.2C58 43 59.4 38 59 33.6Q58.4 29.6 55.8 27.4', PELO, LISTRA_LARANJA, '0% 100%', '', 4.4) +
      `<path d="${corpo}Z" fill="${PELO}"/>${recorte('corpo', `${corpo}Z`, `<path d="M26.6 22L27 37H38.6C38.6 32 37.4 28 36.6 22Z" fill="${BRANCO}"/>${traco('M47 27L45.6 30.4M50.6 30.6L47.2 33.4M53.4 34.6L49.4 36.6M55 39.4L51.4 40', LISTRA_LARANJA, 1.7)}`)}${linha(corpo)}` +
      cabeca(
        RICARDO,
        32,
        16,
        0,
        (['felizes', 'abertos', 'aflitos', 'ofendidos'] as const)[etapa],
        (['lingua', ['sorriso', 'miado'], ['triste', 'miado'], ['reta', 'grito']] as const satisfies readonly (Boca | readonly [Boca, Boca])[])[etapa],
        etapa === 3 ? traco('M-.9 -.7V.5M.9 -.7V.5', TINTA, 0.8) : '',
        CABECA_ABERTA,
      ) +
      `<g class="${etapa === 0 ? '' : 'treme'}"><ellipse cx="32" cy="35.6" rx="15.4" ry="3.2" fill="#4A1F2C" stroke="${LINHA}" stroke-width="1.1"/>${racao}` +
      `<path d="M16.6 35.6C18 39.8 46 39.8 47.4 35.6L49.6 44.4Q49.8 46 48.2 46H15.8Q14.2 46 14.4 44.4Z" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.1"/>` +
      `<path d="M27.4 42.4Q31 39.8 34.4 42.4L37 40.8V44L34.4 42.4Q31 45 27.4 42.4Z" fill="#E7CFA3"/></g>` +
      (etapa === 0 ? '' : etapa === 3 ? direita(-1.6, 1.6) + esquerda : `<g class="bate">${direita(0, 0.6)}</g>`) +
      (etapa === 3
        ? `<g class="impacto">${traco('M13.4 32.6L11.4 31.6M13 35.4H10M13.6 38L11.6 39.2', OURO, 1.1)}</g>` +
          letras(TA, 2.4, 14.4, -10, 1, 'ta1') +
          letras(TA, 3.4, 24.6, -10, 1, 'ta2')
        : etapa === 2
          ? `<g class="impacto">${traco('M44.6 30.4L46 29M45.6 32.6L47.6 32.2', OURO, 1.1)}</g>`
          : '') +
      (etapa === 0 ? '' : letras(MIAU, 47.2, etapa === 1 ? 11 : 13, etapa === 3 ? -8 : -4, 0.82, 'miau')) +
      (etapa === 2 ? suor(49, 3) : '') +
      (comendo ? CHUVA : '') +
      '</g>',
  )
}

// Limite semanal: o Cadu vai se deitando ao longo da semana.
const CINZA = '#7A6A5D'
const LISTRA = '#3F342D'
const CONTORNO = `stroke="${LINHA}" stroke-width="1.3"`
const ALMOFADA = `<path d="M6 41Q4 41 4 43.4T6.4 46.4H57.6Q60 46.4 60 43.4T58 41Q32 38 6 41Z" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.1"/>${traco('M9 43.8Q32 41.6 55 43.8', '#D9B27C', 1)}`

const castanho = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="4" fill="#9A7C5E"/>`
const ponta = (d: string) => traco(d, '#2F2723', 4)

// Braços recolhidos: o de trás dobra junto ao peito e o da frente cruza por cima, com a patinha na borda da almofada.
const ATRAS = 'M12.6 35.2C11.4 36.8 11.2 38.8 12.2 40.2C13.4 41.7 15.6 42 18.4 42.2'
const FRENTE = 'M27.4 36.6C24 36.6 20.6 38 18.4 40C16.8 41.6 16.6 43.4 17.8 44.4C19.4 45.4 21.4 45 22.8 43.8C24.6 42.2 27 42.2 30.4 41.6C32.8 41.2 33.8 39.6 33.3 36.8'
const RECOLHIDOS =
  `<path d="${ATRAS}L21 39Q18.8 36.4 15.2 37.2Z" fill="${CINZA}"/>` +
  recorte('atras', `${ATRAS}L21 39Q18.8 36.4 15.2 37.2Z`, `<path d="M17.2 36C15 38.4 14.8 40.4 15.4 43H22V36Z" fill="${BRANCO}"/>`) +
  traco(`${ATRAS}M15.2 37.3Q18.6 36.6 20.4 38.5`, LINHA, 1.3) +
  `<path d="${FRENTE}Z" fill="${CINZA}"/>` +
  recorte('frente', `${FRENTE}Z`, `<path d="M14 35H22.6C25.4 37.8 25.6 40 25 43.4V46H14Z" fill="${BRANCO}"/>`) +
  traco(`${FRENTE}M24.4 37.2Q26.2 37.8 26.7 39.5`, LINHA, 1.3) +
  traco('M18.8 42.3Q18 43 18.2 44M20.4 42.7Q19.7 43.5 19.9 44.6', LINHA, 0.8)
const PATA_DE_TRAS =
  `<path d="M39.8 41.2C39.4 39.2 41.4 38 43.6 38.4C45.6 38.8 46.8 40 47.2 41.2Z" fill="${BRANCO}"/>` +
  traco('M39.8 41.2C39.4 39.2 41.4 37.8 44 38.3M44.3 30.3C41.4 31.8 40.8 35 42.4 38', LINHA, 1.3) +
  traco('M41.6 40V41M43.1 40V41', LINHA, 0.8)

const caduDeitado = (cochilando = false) => {
  const corpo = cochilando
    ? 'M13 33C12.8 35 12.4 36 12 36.8V41H56.6C56.8 31 49 26.2 37 26.2C28 26.2 18 28 13 33Z'
    : 'M13.9 29C13.8 32 13.4 34 12.6 35.4V41H55.3C55.6 30 48 23 36 22.8C26 22.8 18 25 13.9 29Z'
  const contorno = cochilando ? 'M13 33.6L12.8 35.8M28 26.6C46 25 57 30.6 56.6 41H34' : 'M14 28.6C13.8 32 13.4 34 12.6 35.4M28 23.3C44 21.4 55.8 29 55.3 41H33'
  const listras = cochilando ? 'M37.6 27.4L37.3 32.6M43.6 28L42.6 33.4M49.6 30L48.4 33' : 'M35.6 24.2L35.3 30M41.4 24.8L40.6 31M47.2 27L46 32.8'

  return svg(
    ALMOFADA +
      rabo('M54 39.4C61 40 62 33.6 58.6 30', CINZA, LISTRA, '0% 100%', ponta('M60.4 33Q60 31.2 58.6 30')) +
      `<g class="respira"><path d="${corpo}" fill="${CINZA}"/>${recorte(
        'corpo',
        corpo,
        `${castanho(38.4, 31.4)}<path d="M14.6 26C14.4 32 15 34.4 16.4 37.4L20.4 40L25.6 37.4C28 34 29 32 28.9 26Z" fill="${BRANCO}"/><path d="M33 38Q37 38.4 41 38.2V42H33Z" fill="${BRANCO}"/>${traco(listras, LISTRA, 1.6)}`,
      )}${traco(contorno, LINHA, 1.3)}<g transform="translate(${cochilando ? 1.2 : 0} 0)">${PATA_DE_TRAS}</g></g>` +
      cabeca(CADU, 20.8, cochilando ? 27 : 21, cochilando ? -3 : 0, 'baixos', 'calma', '', CABECA_ABERTA) +
      `<g transform="translate(${cochilando ? '0.4 0.4' : '0 0'})">${RECOLHIDOS}</g>`,
  )
}

const cadu = (usado: number) => {
  if (fase(usado) === 1) return caduDeitado()
  if (fase(usado) === 2) return caduDeitado(true)

  if (fase(usado) === 0) {
    // Sentado: os braços descem do peito em linha contínua até as patinhas.
    const lado = 'M20.6 23.6C20.2 28 21 33 22.4 37L23.6 40.8'
    const costas = 'M38 23.6C39 27.6 43.8 28.6 44 36C44 38.6 43.6 40.2 42.4 41.8'
    const corpo = `${lado}L35 41.8H42.4C43.6 40.2 44 38.6 44 36C43.8 28.6 39 27.6 38 23.6Z`
    const patinha = (d: string, ...xs: number[]) =>
      `<path d="${d}Z" fill="${BRANCO}"/>${traco(d, LINHA, 1.3)}${traco(xs.map(x => `M${x} 42.1V43.3`).join(''), LINHA, 0.8)}`

    return svg(
      ALMOFADA +
        rabo('M42 40C52 42 57 36 53 28', CINZA, LISTRA, '0% 100%', ponta('M54.2 31.5Q54 29.6 53 28')) +
        `<path d="M20.4 30.8C18.6 33.4 18.4 37 20 40.6H24V32Z" fill="${CINZA}"/>${traco('M20.4 30.8C18.6 33.4 18.4 37 20 40.6', LINHA, 1.3)}` +
        patinha('M23.6 40.2Q19.6 39.8 19.5 41.8Q19.6 43.3 21.4 43.3H24', 21.2) +
        `<path d="${corpo}" fill="${CINZA}"/>` +
        recorte(
          'corpo',
          corpo,
          `<path d="M22.2 22C21.8 29.4 25 32 27.4 34.2L28.7 42.4H29.4L30.8 34.2C33 32 36.4 29.4 35.9 22Z" fill="${BRANCO}"/>${traco('M22.4 36.7H25.4M32.7 36.7H35.6M38.7 27.4L37.9 29.2M41.4 30.2L39.3 31.8M43.2 33.4L40.4 34.6', LISTRA, 1.4)}`,
        ) +
        traco(`${lado}${costas}M27.4 34.2L28.6 41M30.8 34.2L29.6 41M36.7 33.4C36.5 36 35.8 38.4 35 40.6M38.3 32.8Q37 33.6 36.7 35.4`, LINHA, 1.3) +
        patinha('M34.8 41.6Q35.2 39.8 37.4 39.8Q40.4 39.9 41.2 42Q40.4 43.4 38 43.4H35', 36.2, 37.8) +
        patinha('M24.4 40.2Q23 41.2 23.1 42.4Q23.4 44.3 26 44.3Q28.8 44.3 28.8 42Q28.8 40.8 28 40', 25, 26.7) +
        patinha('M30.2 40Q29.4 40.8 29.4 42Q29.4 44.3 32.2 44.3Q35 44.3 35.1 42.4Q35.1 41.2 34 40.2', 31.4, 33.1) +
        cabeca(CADU, 29, 16, 0, 'abertos', 'sorriso', '', CABECA_ABERTA),
    )
  }

  // Dormindo: o queixo apoiado nas duas patinhas e o rabo enrolado na frente.
  const corpo = 'M12 41C8 26 22 20.8 34 20.8C48 20.8 55.6 30 53.8 41Z'
  const esquerdo = 'M19.4 40.8C18 39 15.6 38.4 13 38.6C10.6 38.8 9.2 39.8 9.5 41.2C9.9 42.6 11.6 43 13.6 43.2C15.4 43.4 17.4 43.9 18.6 43'
  const direito = 'M19.4 40.8C20.6 39 23.4 38.1 27.4 38L33 39L32 42.4C28.6 42.7 25.6 43.4 23 43.7C20.4 44 18.7 43 19.1 41.4'
  const enrolado = 'M49.8 36.4C46 39 40.6 40 36.4 38.6C33.4 37.4 30.8 37 30.3 39.2C30 41.4 32.4 42.6 35 43.4C41 45.4 48 44.6 53.2 41'
  const braco = (id: string, d: string, branco: string) => `<path d="${d}Z" fill="${CINZA}"/>${recorte(id, `${d}Z`, `<path d="${branco}" fill="${BRANCO}"/>`)}${traco(d, LINHA, 1.3)}`

  return svg(
    ALMOFADA +
      `<g class="respira"><path d="${corpo}" fill="${CINZA}"/>${recorte('corpo', corpo, `${castanho(33.6, 27)}${traco('M36.6 22.4L36.9 28.8M42.8 23.8L42 30M48.2 26.8L46.6 32', LISTRA, 1.6)}`)}<path d="${corpo}" fill="none" ${CONTORNO}/>${traco('M39.6 30.6C36.6 32.4 35.6 36 37.8 39.4', LINHA, 1.3)}</g>` +
      cabeca(CADU, 19.8, 31, -10, 'fechados', 'calma') +
      `<path d="M14.8 38Q20 40 26 37.6L26.6 39.4L19.4 41L13.6 39.4Z" fill="${BRANCO}"/>` +
      braco('esquerdo', esquerdo, 'M16.4 37C14 39.4 13.6 41 14 45H21V37Z') +
      braco('direito', direito, 'M17 37H23.6C25.8 39.4 26 41.4 25.6 45H17Z') +
      traco('M16.9 41.6Q17.4 42.3 17.1 43.1M18.2 41.2L18.7 42.3M20.7 41.4Q19.9 42.1 20.1 43M22.3 41.8Q21.5 42.5 21.8 43.4', LINHA, 0.8) +
      `<path d="${enrolado}V36Z" fill="${CINZA}"/>${recorte('rabo', `${enrolado}V36Z`, `<ellipse cx="33.8" cy="40.2" rx="3.4" ry="2.1" transform="rotate(16 33.8 40.2)" fill="#2F2723"/>${traco('M40.2 38V46M44 37.6L45.6 45M48 36L51 43.6', LISTRA, 1.5)}`)}${traco(enrolado, LINHA, 1.3)}` +
      zzz(38, 12),
  )
}

type Gato = { nome: string; limiares: Limiares; humores: readonly [string, string, string, string]; desenhar: (usado: number, especial?: boolean) => string }

export const GATOS = {
  pintinho: { nome: 'Pintinho', limiares: PADRAO, humores: ['brincando', 'entretido', 'enroscado no fio', 'exausto'], desenhar: pintinho },
  ricardo: { nome: 'Ricardo', limiares: PIDAO, humores: ['satisfeito', 'pedindo comida', 'insistindo no pote', 'ofendido e miando'], desenhar: ricardo },
  cadu: { nome: 'Cadu', limiares: PADRAO, humores: ['atento', 'descansando', 'com sono', 'dormindo'], desenhar: cadu },
} satisfies Record<string, Gato>

export const humorDe = (gato: Gato, usado: number) => escolher(usado, gato.humores, gato.limiares)

// Os filhotes: um para cada agente, com pelagens diferentes para não confundir.
export const LARGURA_FILHOTE = 48
export const ALTURA_FILHOTE = 40
export type Cena = 'trabalhando' | 'esperando' | 'terminou' | 'falhou'

const liso = (pelo: string, escuro: string, iris: string): Cara => ({
  orelha: pelo,
  dentro: '#EDB9B0',
  iris,
  pelo,
  manchas: `<rect x="-14" y="-11" width="28" height="22" fill="${pelo}"/><ellipse cy="7.4" rx="6.4" ry="4.8" fill="${BRANCO}"/>${traco('M-3.6 -9.4L-3 -6.4M0 -9.6V-6.6M3.6 -9.4L3 -6.4', escuro, 1.3)}`,
})
const SIAMES: Cara = {
  orelha: '#8B6B57',
  dentro: '#D9A79A',
  iris: '#8FC1DE',
  pelo: '#EAD6B8',
  manchas: `<rect x="-14" y="-11" width="28" height="22" fill="#EAD6B8"/><ellipse cy="4.6" rx="8.6" ry="6.4" fill="#A98872"/>`,
}
const PELAGENS: readonly Cara[] = [RICARDO, liso('#9299A3', '#6C727C', '#C9C67C'), PINTINHO, SIAMES, CADU, liso('#5D5966', '#403D48', '#E9C26B')]
export const QUANTAS_PELAGENS = PELAGENS.length

export const filhote = (pelagem: number, cena: Cena) => {
  const cara = PELAGENS[pelagem % PELAGENS.length] ?? RICARDO
  const base = `<path d="M8 36.6H40V38Q40 39.2 38.8 39.2H9.2Q8 39.2 8 38Z" fill="#6A6C78" stroke="${LINHA}" stroke-width="1"/>`
  const marca =
    cena === 'falhou'
      ? traco('M24 28.8V32.4M24 34.4V34.5', '#E08A9B', 1.7)
      : `<g fill="${OURO}"><ellipse cx="24" cy="32.8" rx="1.9" ry="1.5"/><circle cx="21.6" cy="30.9" r=".8"/><circle cx="23.2" cy="29.9" r=".8"/><circle cx="24.8" cy="29.9" r=".8"/><circle cx="26.4" cy="30.9" r=".8"/></g>`
  const tampa = `<path d="M12.4 26.4H35.6Q37 26.4 37 27.8V36.6H11V27.8Q11 26.4 12.4 26.4Z" fill="#3F414D" stroke="${LINHA}" stroke-width="1.2"/>${marca}`
  const patas = (['15.4', '32.6'] as const)
    .map((x, i) => `<g class="${cena === 'trabalhando' ? `digita${i === 1 ? ' digita2' : ''}` : ''}"><ellipse cx="${x}" cy="26" rx="2.9" ry="2.1" fill="${BRANCO}" stroke="${LINHA}" stroke-width="1.1"/></g>`)
    .join('')

  if (cena === 'terminou') {
    const corpo = 'M15.4 36.6C14.4 31 17 25 24 25S33.6 31 32.6 36.6Z'

    return svg(
      `<path d="${corpo}" fill="${cara.pelo}" stroke="${LINHA}" stroke-width="1.3"/>${recorte('barriga', corpo, `<ellipse cx="24" cy="34" rx="5.4" ry="7" fill="${BRANCO}"/>`)}` +
        cabeca(cara, 24, 17, 0, 'felizes', 'sorriso') +
        base +
        pata(19.6, 35.6) +
        pata(28.4, 35.6) +
        `<g class="brilha"><path d="M42 5L43.3 8.2L46.6 9.4L43.3 10.6L42 13.8L40.7 10.6L37.4 9.4L40.7 8.2Z" fill="${OURO}"/></g>`,
      LARGURA_FILHOTE,
      ALTURA_FILHOTE,
    )
  }

  const olhos: Olhos = cena === 'falhou' ? 'aflitos' : cena === 'esperando' ? 'baixos' : 'abertos'

  return svg(
    cabeca(cara, 24, 17, 0, olhos, cena === 'falhou' ? 'triste' : 'sorriso') +
      base +
      tampa +
      patas +
      (cena === 'falhou' ? suor(41, 4) : cena === 'esperando' ? `<g fill="${OURO}"><circle cx="39.6" cy="8" r="1.1"/><circle cx="42.8" cy="8" r="1.1"/><circle cx="46" cy="8" r="1.1"/></g>` : ''),
    LARGURA_FILHOTE,
    ALTURA_FILHOTE,
  )
}

/** O saco de ração do botão. */
export const sacoDeRacao = svg(
  `<path d="M13 9L11 5.6H37L35 9Z" fill="#C9B48F" stroke="${LINHA}" stroke-width="1.3"/>` +
    `<path d="M13 9H35L37.6 35.4Q37.8 37.6 35.6 37.6H12.4Q10.2 37.6 10.4 35.4Z" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.3"/>` +
    `<path d="M12.2 17.4H35.8L36.8 28.4H11.2Z" fill="${BRANCO}"/><path d="M17 23Q21.6 18.6 26.4 23L30.4 20.4V25.6L26.4 23Q21.6 27.4 17 23Z" fill="${OURO}"/><circle cx="20" cy="22.4" r=".7" fill="${TINTA}"/>`,
  LARGURA_FILHOTE,
  ALTURA_FILHOTE,
)

// Um traço que se dobra: o mesmo caminho em várias posições, para o corpo se mexer sem virar peças soltas.
const dobrar = (nome: string, quadros: readonly string[], segundos: number) =>
  `.${nome}{animation:${nome} ${segundos}s linear infinite}@keyframes ${nome}{${[...quadros, quadros[0] ?? ''].map((d, i) => `${n1((i * 100) / quadros.length)}%{d:path("${d}")}`).join('')}}`
const vestir = (d: string, classe: string, cor: string) => `<path class="${classe}" d="${d}" fill="${cor}" stroke="${LINHA}" stroke-width="1.3"/>`

// O Pintinho andando. A cabeça fica em (0, 17) e o chão em 46; ele olha para nós e caminha para a direita.
const CHAO = 46
const PASSOS_DO_CICLO = 8
const CICLO_S = 1
// Onde está a patinha em cada momento do passo: apoiada, ela fica para trás; no ar, volta para a frente.
const pisada = (meio: number, momento: number) => {
  const giro = 2 * Math.PI * momento

  return { x: meio + 5 * Math.cos(giro), y: CHAO - 3.6 * Math.max(0, -Math.sin(giro)) }
}
type Pisada = ReturnType<typeof pisada>
// Peito do pé, dedos, sola e calcanhar, sempre no mesmo sentido.
const patinhaEmTraco = ({ x, y }: Pisada) =>
  `${n1(x + 2.4)} ${n1(y - 4.4)}C${n1(x + 4.9)} ${n1(y - 3.4)} ${n1(x + 5)} ${n1(y)} ${n1(x + 2)} ${n1(y)}H${n1(x - 1.2)}C${n1(x - 3.9)} ${n1(y)} ${n1(x - 3.7)} ${n1(y - 2.8)} ${n1(x - 2.5)} ${n1(y - 4.4)}`
const dedinhos = ({ x, y }: Pisada) => `M${n1(x + 1.2)} ${n1(y - 2)}V${n1(y - 0.8)}M${n1(x + 2.9)} ${n1(y - 2.1)}V${n1(y - 0.9)}`

// Do queixo às costas em um traço só: peito, perna da frente, barriga, perna de trás e lombo.
const corpoAndando = (frente: Pisada, tras: Pisada) =>
  `M5.6 25.6C7.8 28.6 7.6 32.4 5.4 35C4 36.8 ${n1(frente.x + 2.8)} ${n1(frente.y - 8)} ${patinhaEmTraco(frente)}` +
  `C${n1(frente.x - 2)} ${n1(frente.y - 7.4)} -5.4 38.6 -5.6 35.6C-10 37.8 -16.4 37.8 -20.4 35.4` +
  `C-19.4 38.4 ${n1(tras.x + 2.8)} ${n1(tras.y - 7.6)} ${patinhaEmTraco(tras)}` +
  `C${n1(tras.x - 3.4)} ${n1(tras.y - 7.6)} -33.6 38 -33.8 32.4C-34 26.4 -29.6 22.6 -23.4 22.4C-17.6 22.2 -13.4 23.4 -8 22.4`
const pernaDeLa = (ombro: number, pe: Pisada) =>
  `M${n1(ombro + 3)} 31C${n1(ombro + 3)} 35 ${n1(pe.x + 2.6)} ${n1(pe.y - 8)} ${patinhaEmTraco(pe)}C${n1(pe.x - 2.4)} ${n1(pe.y - 8)} ${n1(ombro - 2.6)} 35 ${n1(ombro - 2.6)} 31`

const andar = () => {
  const momentos = Array.from({ length: PASSOS_DO_CICLO }, (_, i) => i / PASSOS_DO_CICLO)
  const perto = momentos.map(m => [pisada(-0.4, m), pisada(-27.4, m + 0.25)] as const)
  const longe = momentos.map(m => [pisada(2.4, m + 0.5), pisada(-24, m + 0.75)] as const)

  return {
    corpo: perto.map(([frente, tras]) => corpoAndando(frente, tras)),
    dedos: perto.map(([frente, tras]) => dedinhos(frente) + dedinhos(tras)),
    frenteDeLa: longe.map(([frente]) => pernaDeLa(1.6, frente)),
    trasDeLa: longe.map(([, tras]) => pernaDeLa(-24, tras)),
  }
}
const ANDAR = andar()
const ESTILO_DE_ANDAR = `<style>${dobrar('anda-corpo', ANDAR.corpo, CICLO_S)}${dobrar('anda-dedos', ANDAR.dedos, CICLO_S)}${dobrar('anda-frente', ANDAR.frenteDeLa, CICLO_S)}${dobrar('anda-tras', ANDAR.trasDeLa, CICLO_S)}.anda-cabeca{animation:quicar ${CICLO_S / 2}s ease-in-out infinite}</style>`

const pintinhoAndando = () => {
  // Parado (sem animação, por escolha da pessoa), fica no meio de um passo.
  const [corpo = '', dedos = '', frenteDeLa = '', trasDeLa = ''] = [ANDAR.corpo[1], ANDAR.dedos[1], ANDAR.frenteDeLa[1], ANDAR.trasDeLa[1]]

  return (
    ESTILO_DE_ANDAR +
    vestir(trasDeLa, 'anda-tras', '#F1EADF') +
    vestir(frenteDeLa, 'anda-frente', '#F1EADF') +
    rabo('M-31 29.6C-38.6 29.4 -42.4 24 -41 17.6Q-40.2 14.8 -37.6 14.2', LARANJA, '#F1D3AC', '100% 100%', '', 4.6) +
    vestir(corpo, 'anda-corpo', BRANCO) +
    recorte('lombo', `${corpo}Z`, `<ellipse cx="-28.4" cy="25.4" rx="6.6" ry="5" fill="${LARANJA}"/><ellipse cx="-14.6" cy="22.6" rx="4.4" ry="2.8" fill="${LARANJA}"/>`) +
    // O contorno por cima da mancha, e a curva da coxa como no Cadu deitado.
    `<path class="anda-corpo" d="${corpo}" fill="none" stroke="${LINHA}" stroke-width="1.3"/>` +
    linha('M-25.4 29.4C-21.8 30.4 -20 33 -20.8 36.4') +
    `<path class="anda-dedos" d="${dedos}" fill="none" stroke="${LINHA}" stroke-width=".8"/>` +
    `<g class="anda-cabeca">${cabeca(PINTINHO, 0, 17, 0, 'abertos', 'sorriso', '', CABECA_ABERTA)}</g>`
  )
}

// Sentado, com os dois braços descendo do peito: a pose que já é dele, sem o fio do novelo.
const pintinhoSentado = (olhos: Olhos, boca: Boca) => {
  const corpo = 'M16.4 27C15.6 31 12 33.6 12 39.4V45H32.6C34.2 39 32.8 32 29.4 27'

  return (
    rabo('M14 42.2C8 42 4 38 4.2 33Q4.4 30.6 5.6 29.6', LARANJA, '#F1D3AC', '100% 100%', '', 4.6) +
    `<path d="${corpo}Z" fill="${BRANCO}"/>${recorte('corpo', `${corpo}Z`, `<ellipse cx="13" cy="37.4" rx="4.4" ry="4.4" fill="${LARANJA}"/>`)}${linha(corpo)}` +
    cheio('M12.4 43.6Q12 45.5 14 45.5H17V42.6Q14 41.8 12.4 43.6') +
    cheio('M32.4 43.2Q33 45.5 31 45.5H28.4V42.6Q31 42 32.4 43.2') +
    cheio('M14.8 36.6Q15.4 40 17 42.6Q15.8 46.5 19 46.5Q22 46.5 21.4 42.6Q20.8 40 20.8 36.6') +
    cheio('M24.4 36.6Q24.4 40 23.9 42.6Q23.2 46.5 26.2 46.5Q29.4 46.5 28.3 42.6Q29.8 40 30.2 36.6') +
    dedos(18.3, 19.9, 25.4, 27) +
    cabeca(PINTINHO, 23, 18, 0, olhos, boca, '', CABECA_ABERTA)
  )
}

const POTE_CHEIO =
  `<ellipse cx="32" cy="35.6" rx="15.4" ry="3.2" fill="#4A1F2C" stroke="${LINHA}" stroke-width="1.1"/>` +
  `<path d="M19 36C22 30.6 26.4 27.2 32 27.2S42 30.6 45 36Q32 38.8 19 36Z" fill="#9A6A3C" stroke="${LINHA}" stroke-width=".9"/><g fill="#C99A62"><circle cx="32" cy="29.6" r="1.2"/><circle cx="28" cy="31.6" r="1.2"/><circle cx="36" cy="31.4" r="1.2"/><circle cx="31.6" cy="33.4" r="1.2"/><circle cx="25.4" cy="34.4" r="1.2"/><circle cx="38.8" cy="34.4" r="1.2"/></g>` +
  `<path d="M16.6 35.6C18 39.8 46 39.8 47.4 35.6L49.6 44.4Q49.8 46 48.2 46H15.8Q14.2 46 14.4 44.4Z" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.1"/>` +
  `<path d="M27.4 42.4Q31 39.8 34.4 42.4L37 40.8V44L34.4 42.4Q31 45 27.4 42.4Z" fill="#E7CFA3"/>`

// O caminho até o pote: o Pintinho anda conforme a tarefa avança, senta para esperar e senta feliz quando chega.
export const LARGURA_TRILHA = 240
export const ALTURA_TRILHA = 54
export type Passeio = 'andando' | 'esperando' | 'chegou'

export const trilha = (porcento: number | null, passeio: Passeio) => {
  const [inicio, fim] = [48, 184]
  const x = passeio === 'chegou' ? fim + 3 : inicio + ((fim - inicio) * (porcento ?? 0)) / 100
  const chao = (ate: number, cor: string, opacidade = 1) => `<path d="M5 49.4H${n1(ate)}" stroke="${cor}" stroke-width="5" stroke-opacity="${opacidade}"/>`

  return svg(
    chao(LARGURA_TRILHA - 5, '#9A8F87', 0.35) +
      (porcento === null && passeio !== 'chegou' ? '' : chao(passeio === 'chegou' ? LARGURA_TRILHA - 5 : x + 4, ROMA)) +
      `<g transform="translate(192.4 9.6) scale(.8)">${POTE_CHEIO}</g>` +
      (passeio === 'andando'
        ? `<g transform="translate(${n1(x)} .9)">${pintinhoAndando()}</g>`
        : `<g transform="translate(${n1(x - 23)} .4)">${passeio === 'chegou' ? pintinhoSentado('felizes', 'lingua') : pintinhoSentado('abertos', 'calma')}</g>`),
    LARGURA_TRILHA,
    ALTURA_TRILHA,
  )
}

export const LARGURA_CAIXA = 108
export const ALTURA_CAIXA = 80
const GRAO = '#E3CFA3'
const GRAO_ESCURO = '#CDB483'

// O braço que cava: nasce no ombro, dobra e termina na patinha branca, sem emenda.
const bracoCavando = (px: number, py: number) =>
  `M20.8 28.4C19 31.6 ${n1(px + 0.4)} ${n1(py - 8.6)} ${n1(px - 2.8)} ${n1(py - 2.4)}C${n1(px - 4.8)} ${n1(py + 1.8)} ${n1(px + 1.2)} ${n1(py + 3.8)} ${n1(px + 3.2)} ${n1(py + 0.4)}C${n1(px + 6)} ${n1(py - 4.2)} 26.4 38.8 27.6 33.8`
const punho = (px: number, py: number) => `M${n1(px - 8)} ${n1(py - 4.6)}L${n1(px + 8)} ${n1(py - 1.4)}V${n1(py + 8)}H${n1(px - 8)}Z`
const listraDoBraco = (px: number, py: number) => `M${n1((px - 3 + 17) / 2)} ${n1((py + 26) / 2)}L${n1((px + 5 + 24) / 2)} ${n1((py + 32) / 2)}`
const dedosCavando = (px: number, py: number) => `M${n1(px - 1.4)} ${n1(py - 0.2)}L${n1(px - 1.9)} ${n1(py + 1.2)}M${n1(px + 0.5)} ${n1(py + 0.4)}L${n1(px + 0.2)} ${n1(py + 1.8)}`
// Estica, puxa a areia e levanta a pata para recomeçar.
const CAVADAS = [[11.6, 40], [12.4, 42.6], [15.6, 43.6], [18.8, 43], [19, 40], [16.4, 37.4], [13.4, 37.6]] as const
const cavada = (como: (px: number, py: number) => string) => CAVADAS.map(([px, py]) => como(px, py))
const ESTILO_DE_CAVAR = `<style>${dobrar('cava-braco', cavada(bracoCavando), 1.1)}${dobrar('cava-punho', cavada(punho), 1.1)}${dobrar('cava-listra', cavada(listraDoBraco), 1.1)}${dobrar('cava-dedos', cavada(dedosCavando), 1.1)}</style>`

// O Cadu sentado de sempre, com um dos braços livre para cavar.
const caduNaAreia = (cavando: boolean) => {
  const lado = 'M20.6 23.6C20.2 28 21 33 22.4 37L23.6 40.8'
  const costas = 'M38 23.6C39 27.6 43.8 28.6 44 36C44 38.6 43.6 40.2 42.4 41.8'
  const corpo = `${lado}L35 41.8H42.4C43.6 40.2 44 38.6 44 36C43.8 28.6 39 27.6 38 23.6Z`
  const patinha = (d: string, ...xs: number[]) => `<path d="${d}Z" fill="${BRANCO}"/>${traco(d, LINHA, 1.3)}${traco(xs.map(x => `M${x} 42.1V43.3`).join(''), LINHA, 0.8)}`
  const [px, py] = CAVADAS[1]
  const braco = bracoCavando(px, py)

  return (
    rabo('M42 40C52 42 57 36 53 28', CINZA, LISTRA, '0% 100%', ponta('M54.2 31.5Q54 29.6 53 28')) +
    `<path d="M20.4 30.8C18.6 33.4 18.4 37 20 40.6H24V32Z" fill="${CINZA}"/>${traco('M20.4 30.8C18.6 33.4 18.4 37 20 40.6', LINHA, 1.3)}` +
    patinha('M23.6 40.2Q19.6 39.8 19.5 41.8Q19.6 43.3 21.4 43.3H24', 21.2) +
    `<path d="${corpo}" fill="${CINZA}"/>` +
    recorte(
      'corpo',
      corpo,
      `<path d="M22.2 22C21.8 29.4 25 32 27.4 34.2L28.7 42.4H29.4L30.8 34.2C33 32 36.4 29.4 35.9 22Z" fill="${BRANCO}"/>${traco(`${cavando ? '' : 'M22.4 36.7H25.4'}M32.7 36.7H35.6M38.7 27.4L37.9 29.2M41.4 30.2L39.3 31.8M43.2 33.4L40.4 34.6`, LISTRA, 1.4)}`,
    ) +
    traco(`${lado}${costas}M27.4 34.2L28.6 41M30.8 34.2L29.6 41M36.7 33.4C36.5 36 35.8 38.4 35 40.6M38.3 32.8Q37 33.6 36.7 35.4`, LINHA, 1.3) +
    patinha('M34.8 41.6Q35.2 39.8 37.4 39.8Q40.4 39.9 41.2 42Q40.4 43.4 38 43.4H35', 36.2, 37.8) +
    (cavando ? '' : patinha('M24.4 40.2Q23 41.2 23.1 42.4Q23.4 44.3 26 44.3Q28.8 44.3 28.8 42Q28.8 40.8 28 40', 25, 26.7)) +
    patinha('M30.2 40Q29.4 40.8 29.4 42Q29.4 44.3 32.2 44.3Q35 44.3 35.1 42.4Q35.1 41.2 34 40.2', 31.4, 33.1) +
    (cavando
      ? `<path class="cava-braco" d="${braco}" fill="${CINZA}"/><clipPath id="braco"><path class="cava-braco" d="${braco}"/></clipPath><g clip-path="url(#braco)"><path class="cava-punho" d="${punho(px, py)}" fill="${BRANCO}"/><path class="cava-listra" d="${listraDoBraco(px, py)}" fill="none" stroke="${LISTRA}" stroke-width="1.4"/></g>` +
        `<path class="cava-braco" d="${braco}" fill="none" stroke="${LINHA}" stroke-width="1.3"/><path class="cava-dedos" d="${dedosCavando(px, py)}" fill="none" stroke="${LINHA}" stroke-width=".8"/>`
      : '') +
    cabeca(CADU, 29, 16, cavando ? -5 : 0, cavando ? 'baixos' : 'felizes', cavando ? 'calma' : 'sorriso', '', CABECA_ABERTA)
  )
}

// A papelada da conversa, enfiada na areia.
const papel = (x: number, y: number, giro: number) =>
  `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M-5.4 -13H3L6.4 -9.6V6H-5.4Z" fill="${BRANCO}" stroke="${LINHA}" stroke-width="1.1"/><path d="M3 -13V-9.6H6.4" fill="none" stroke="${LINHA}" stroke-width=".9"/><path d="M-2.8 -8.4H1M-2.8 -5.4H3.8M-2.8 -2.4H3.8M-2.8 .6H2.4" stroke="#B9AA9C" stroke-width="1" fill="none"/></g>`
const monte = (d: string) => `<path d="${d}" fill="${GRAO}" stroke="${LINHA}" stroke-width="1.1"/>`
const graozinhos = (...pontos: (readonly [number, number])[]) => `<g fill="${GRAO_ESCURO}">${pontos.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7"/>`).join('')}</g>`

/** O Cadu na caixa de areia: enterrando a papelada quando há o que tirar, satisfeito quando já limpou. */
export const caixaDeAreia = (cavando: boolean) => {
  const boca = 'M19 45H89Q91.4 45 92.6 47L98.6 57.4H9.4L15.4 47Q16.6 45 19 45Z'

  return svg(
    (cavando ? ESTILO_DE_CAVAR : '') +
      `<path d="${boca}" fill="#7E3247" stroke="${LINHA}" stroke-width="1.3"/>` +
      recorte('areia', boca, `<path d="M8 50.6Q22 47.4 38 49T70 48.6T100 50.4V60H8Z" fill="${GRAO}"/>${cavando ? '' : traco('M14 53.6Q30 51.4 42 53.2M70 52.6Q82 51 94 53.4M12 56.4Q24 54.4 36 56M74 55.6Q86 54 97 56.2', GRAO_ESCURO, 0.9)}`) +
      (cavando ? papel(83, 49, 14) + papel(74, 50.4, -9) : '') +
      `<g transform="translate(25 9.4)">${caduNaAreia(cavando)}</g>` +
      (cavando
        ? monte('M62 57.4C64 51.6 70 49.4 76 50.4C82 48.4 91 50.4 95 57.4') +
          papel(23, 53.4, -20) +
          monte('M12 57.4C13.4 52.6 19 50.8 24.4 51.8C30 51 35.4 53.4 36.6 57.4') +
          graozinhos([70, 54], [79, 53.4], [86, 55.2], [20, 55], [28, 54.4]) +
          `<g fill="${GRAO}" stroke="${LINHA}" stroke-width=".6"><g class="joga"><circle cx="37" cy="47" r="1.3"/><circle cx="34" cy="49.4" r=".9"/></g><g class="joga joga2"><circle cx="35.4" cy="49" r="1.1"/><circle cx="38.6" cy="49.6" r=".9"/></g></g>`
        : graozinhos([24, 52.4], [88, 51.6], [80, 57], [18, 57.4]) +
          `<g class="brilha"><path d="M89 22L90.3 25.2L93.6 26.4L90.3 27.6L89 30.8L87.7 27.6L84.4 26.4L87.7 25.2Z" fill="${OURO}"/></g><g class="brilha"><path d="M20 27L20.9 29.2L23.2 30L20.9 30.8L20 33L19.1 30.8L16.8 30L19.1 29.2Z" fill="${OURO}"/></g>`) +
      `<path d="M7.4 57H100.6Q102.4 57 102 58.8L98.6 73.6Q98 76 95.6 76H12.4Q10 76 9.4 73.6L6 58.8Q5.6 57 7.4 57Z" fill="${ROMA}" stroke="${LINHA}" stroke-width="1.3"/>${traco('M10.4 60.4H97.6', '#C46A80', 1)}` +
      `<g fill="#E7CFA3" transform="translate(54 69)"><ellipse rx="2.7" ry="2.1" cy=".8"/><circle cx="-3.4" cy="-2" r="1.1"/><circle cx="-1.2" cy="-3.4" r="1.1"/><circle cx="1.2" cy="-3.4" r="1.1"/><circle cx="3.4" cy="-2" r="1.1"/></g>`,
    LARGURA_CAIXA,
    ALTURA_CAIXA,
  )
}
