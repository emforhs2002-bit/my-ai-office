// AI 오피스 현황 페이지. 보기 전용이며, 그림은 AI 오피스 화면에서 가져왔다.
import { characterOf } from './characters.js?v=b2b48e11'

const $ = id => document.getElementById(id)
const SVG = 'http://www.w3.org/2000/svg'

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else node.setAttribute(key, value)
  }
  node.append(...children)
  return node
}
function svg(tag, props = {}, ...children) {
  const node = document.createElementNS(SVG, tag)
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value)
  node.append(...children)
  return node
}


// ── 사무실 그리기 ─────────────────────────────────────
// 바닥은 16×17칸에서 시작하고, 부서 두 개가 늘 때마다 앞쪽으로 넓어진다.
// x는 오른쪽 아래, y는 왼쪽 아래로 뻗는다.
const W = 16, T = 41, BASE = 17, WING = 4.7
let D = BASE
let CORNER = 0
let VIEW = [0, 0]
const at = (x, y, z = 0) => [CORNER + (x - y) * T, 132 + (x + y) * T / 2 - z]
// 뒷벽 모서리에서 잰 화면 거리로 정하는 편이 쉬운 자리를 칸 좌표로 바꾼다
const px = (left, top) => [(left / T + (top - 132) / (T / 2)) / 2, ((top - 132) / (T / 2) - left / T) / 2]
const poly = (points, cls) => svg('polygon', { points: points.map(p => p.map(n => n.toFixed(1)).join()).join(' '), class: cls })

function box(x, y, w, d, h, material, z = 0) {
  return svg('g', { class: material },
    poly([at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z)], 'left-face'),
    poly([at(x + w, y, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x + w, y, z)], 'right-face'),
    poly([at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)], 'top-face'))
}
const rug = (x, y, w, d, name) => poly([at(x, y), at(x + w, y), at(x + w, y + d), at(x, y + d)], `rug-${name}`)

function plant(x, y) {
  const [cx, cy] = at(x + 0.3, y + 0.3, 26)
  const leaf = (dx, dy, rx, ry, turn, cls) => svg('ellipse', { cx: cx + dx, cy: cy + dy, rx, ry, transform: `rotate(${turn} ${cx + dx} ${cy + dy})`, class: `leaf ${cls}` })
  return svg('g', {}, box(x, y, 0.6, 0.6, 22, 'pot'), leaf(-11, -12, 8, 18, -32, 'back'), leaf(11, -12, 8, 18, 32, 'back'), leaf(0, -20, 9, 22, 0, ''))
}

// 책상과 모니터. 화면 불빛은 그 자리 직원이 일할 때 켜진다.
function desk(x, y, seat, w = 1.7) {
  const mx = x + w / 2 - 0.5
  const screen = poly([at(mx + 0.08, y + 0.37, 58), at(mx + 0.92, y + 0.37, 58), at(mx + 0.92, y + 0.37, 36), at(mx + 0.08, y + 0.37, 36)], 'screen')
  screen.dataset.seat = seat
  return svg('g', {}, box(x + 0.1, y + 0.1, 0.15, 0.9, 28, 'dark'), box(x + w - 0.25, y + 0.1, 0.15, 0.9, 28, 'dark'), box(x, y, w, 1.1, 5, 'wood', 26),
    box(mx, y + 0.2, 1, 0.16, 30, 'dark', 32), screen)
}

// 책이 꽂힌 책장. 오른쪽을 보고 선다.
function shelf(x, y) {
  const front = x + 0.5
  const face = (from, to, low, high, cls) => poly([at(front, from, high), at(front, to, high), at(front, to, low), at(front, from, low)], cls)
  const books = []
  for (let i = 0; i < 18; i++) {
    const row = i < 9 ? 0 : 1
    const left = y + 0.15 + (i % 9) * 0.27
    books.push(face(left, left + 0.22, 7 + row * 27, 23 + row * 27 + (i * 7 % 4) * 2, `book-${(i * 5 + row) % 4}`))
  }
  return [box(x, y, 0.5, 2.7, 60, 'wood'), face(y + 0.1, y + 2.6, 4, 56, 'screen'), ...books]
}

function windows(side, spots) {
  return spots.map(([from, to]) => side === 'right'
    ? poly([at(from, 0, 104), at(to, 0, 104), at(to, 0, 44), at(from, 0, 44)], 'glass')
    : poly([at(0, from, 104), at(0, to, 104), at(0, to, 44), at(0, from, 44)], 'glass'))
}

const BUILT_IN_ROOMS = {
  plan: { label: [5.7, 4.7], seats: [[4.7, 1.6], [2.6, 4.1], [4.6, 3.3], [1.2, 3.4], [5.4, 2.5]] },
  dev: { label: [11.2, 5], seats: [[8.35, 2.6], [11.05, 2.6], [13.75, 2.6], [9.7, 4.2], [12.4, 4.2]] },
  check: { label: [14.9, 11.1], seats: [[12.0, 8.7], [14.6, 8.7], [12.2, 11.1], [14.4, 10.9]] },
  front: { label: [10.1, 10.9], seats: [[8.6, 8.2], [7.2, 9.0]] },
  mkt: { label: [6.4, 16.5], seats: [[2.1, 14.5], [5.3, 14.5], [1.7, 16.4], [7.8, 14.1]] },
  study: { label: [15.4, 16.6], seats: [[13.6, 14.5], [11.2, 14.4], [12.2, 15.9], [10.4, 15.9]] },
  lounge: { title: '휴게실', label: [5.3, 11.2], seats: [px(-282, 338), px(-160, 336), px(-346, 394), px(-222, 392), px(-98, 394)] },
}
const BOSS_SEAT = [8.6, 11.3]
let ROOMS = {}
let builtFor = null

// 부서가 바뀌면 사무실을 다시 짓는다. 추가한 부서는 앞쪽에 두 칸씩 붙는다.
function buildStage(departments) {
  const mark = JSON.stringify(departments.map(one => [one.id, one.name]))
  if (mark === builtFor) return
  builtFor = mark
  const extra = departments.filter(one => one.isCustom)
  D = BASE + Math.ceil(extra.length / 2) * WING
  CORNER = D * T + 20
  VIEW = [(W + D) * T + 40, 132 + (W + D) * T / 2 + 36]
  ROOMS = { lounge: BUILT_IN_ROOMS.lounge }
  for (const one of departments) if (BUILT_IN_ROOMS[one.id]) ROOMS[one.id] = { ...BUILT_IN_ROOMS[one.id], title: one.name }
  const wings = extra.map((one, index) => {
    const x = index % 2 ? 8.7 : 0.4
    const y = BASE + Math.floor(index / 2) * WING + 0.1
    ROOMS[one.id] = { title: one.name, label: [x + 6.7, y + 4.1], seats: [[x + 1.7, y + 2.1], [x + 4.7, y + 2.1], [x + 3.2, y + 3.6], [x + 6.2, y + 2.4]] }
    return [rug(x, y, index % 2 ? 6.9 : 7.7, 4.2, `x${index % 3}`), desk(x + 0.8, y + 0.4, `${one.id}-0`), desk(x + 3.8, y + 0.4, `${one.id}-1`), plant(x + 6.1, y + 0.2)]
  })

  const H = 132
  const leftWindows = [[1, 3.2], [4, 6.2], [7.6, 9.4], [10, 11.6], [12.8, 14.4], [15, 16.6]]
  for (let y = BASE; y + 4 < D; y += WING) leftWindows.push([y + 0.8, y + 3.4])
  const scene = svg('svg', { viewBox: `0 0 ${VIEW.join(' ')}`, 'aria-hidden': 'true' },
    poly([at(0, 0, H), at(0, D, H), at(0, D), at(0, 0)], 'wall-l'),
    poly([at(0, 0, H), at(W, 0, H), at(W, 0), at(0, 0)], 'wall-r'),
    ...windows('left', leftWindows),
    ...windows('right', [[1, 3], [4, 6], [7.6, 9.6], [10.4, 12.4], [13.2, 15.2]]),
    poly([at(0, 0), at(W, 0), at(W, D), at(0, D)], 'floor'),
    rug(0.4, 0.5, 5.8, 4.6, 'plan'), rug(7, 0.5, 8.6, 4.8, 'dev'), rug(0.4, 6.2, 5.6, 5.4, 'lounge'),
    rug(6.4, 6.6, 4.2, 5, 'front'), rug(11, 6.6, 4.6, 5, 'check'),
    rug(0.4, 12.4, 7.7, 4.2, 'mkt'), rug(8.7, 12.4, 6.9, 4.2, 'study'),
    // 뒤에서 앞 순서로 놓는다
    plant(0.4, 0.5), plant(6.3, 0.3), plant(15.1, 0.4),
    box(1.7, 1.9, 2.5, 1.5, 28, 'wood'), box(2.1, 2.2, 0.6, 0.45, 1, 'paper', 28), box(3.1, 2.7, 0.6, 0.45, 1, 'paper', 28),
    desk(7.5, 0.9, 'dev-0'), desk(10.2, 0.9, 'dev-1'), desk(12.9, 0.9, 'dev-2'),
    box(0.6, 6.5, 0.9, 3.0, 17, 'sofa'), box(0.6, 6.5, 0.3, 3.0, 36, 'sofa'),
    desk(7.7, 6.8, 'front-0'), box(7.5, 9.6, 2.3, 1.0, 30, 'dark'), box(8.0, 9.8, 0.6, 0.45, 1, 'paper', 30),
    desk(11.2, 7.0, 'check-0'), desk(13.8, 7.0, 'check-1'), box(12.5, 9.4, 1.7, 0.9, 27, 'wood'), box(12.9, 9.6, 0.6, 0.45, 1, 'paper', 27),
    desk(1.2, 12.8, 'mkt-0'), desk(4.4, 12.8, 'mkt-1'), plant(7.3, 12.5),
    ...shelf(8.8, 13.4), desk(12.7, 12.8, 'study-0'), ...wings.flat())

  people.clear()
  const stage = $('stage')
  const ratio = VIEW[0] / VIEW[1]
  stage.style.aspectRatio = String(ratio)
  stage.style.setProperty('--ratio', ratio.toFixed(3))
  stage.replaceChildren(scene, ...Object.values(ROOMS).map(room => place(el('span', { class: 'room' }, room.title), room.label)),
    place(makePerson({ id: 'boss', name: '대표', nick: BOSS_NICK }), BOSS_SEAT))
  // 좁은 화면에서는 가운데부터 보여 준다
  $('pan').scrollLeft = ($('pan').scrollWidth - $('pan').clientWidth) / 2
}

function place(node, [x, y]) {
  const [left, top] = at(x, y)
  node.style.left = `${left / VIEW[0] * 100}%`
  node.style.top = `${top / VIEW[1] * 100}%`
  node.style.zIndex = String(Math.round(top))
  return node
}

const BOSS_NICK = '미나리'
const people = new Map()
const wearsGlasses = one => ['reviewer', 'security'].includes(one.id) || Boolean(one.gate)

// 별명에 맞는 과일이나 채소를 그린다. 사무실의 직원과 채팅의 얼굴이 함께 쓴다.
function drawCharacter(one) {
  const { body, under = [], over = [] } = characterOf(one.nick)
  const draw = parts => parts.map(([tag, props]) => svg(tag, props))
  return [
    ...draw(under),
    svg('ellipse', { cx: 32, cy: 90, rx: 6, ry: 4, class: 'shade' }), svg('ellipse', { cx: 48, cy: 90, rx: 6, ry: 4, class: 'shade' }),
    svg('path', { d: body, class: 'body' }),
    ...draw(over),
    svg('g', { class: 'open' }, svg('circle', { cx: 32, cy: 48, r: 3.4, class: 'ink' }), svg('circle', { cx: 48, cy: 48, r: 3.4, class: 'ink' })),
    svg('path', { d: 'M28 48q4 4 8 0M44 48q4 4 8 0', class: 'line closed' }),
    ...(wearsGlasses(one) ? [svg('path', { d: 'M24 48a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M40 48a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', class: 'line' })] : []),
    svg('path', { d: 'M36 57q4 4 8 0', class: 'line' }),
  ]
}

function makePerson(one) {
  const art = svg('svg', { viewBox: '0 0 80 100', 'aria-hidden': 'true' },
    svg('ellipse', { cx: 40, cy: 93, rx: 24, ry: 6, class: 'shadow' }), svg('g', { class: 'bob' }, ...drawCharacter(one)))
  // 별명을 위에, 하는 일을 아래 줄 < > 안에 적는다
  const small = el('small')
  const tag = el('span', { class: 'tag' }, ...(one.nick ? [el('b', {}, one.nick), el('span', { class: 'role' }, `<${one.name}>`)] : [el('b', {}, one.name)]), small)
  const say = el('span', { class: 'say', hidden: '' })
  const photo = el('img', { class: 'photo', alt: '', hidden: '' })
  const node = el('div', { class: 'person' }, art, photo, say, tag)
  node.style.setProperty('--c', characterOf(one.nick).color)
  people.set(one.id, { node, small, say, photo })
  return node
}

// 상대 옆자리. 첫 손님은 오른쪽, 둘째는 왼쪽, 그다음은 앞쪽에 선다.
const BESIDE = [[1.4, -0.4], [-0.4, 1.4], [1.3, 1.3], [2.4, 0.5]]
function besideOf([x, y], order) {
  const [dx, dy] = BESIDE[order % BESIDE.length]
  const [left, right] = [[x + dx, y + dy], [x - 0.4, y + 1.4]]
  return left[0] > W - 0.6 || left[1] < 0.8 ? right : left
}

// 옮길 때는 걷는 모습으로 움직인다.
function walkTo(node, spot) {
  const mark = spot.join()
  if (node.dataset.spot && node.dataset.spot !== mark) {
    node.classList.add('walking')
    clearTimeout(node.walkTimer)
    node.walkTimer = setTimeout(() => node.classList.remove('walking'), 1700)
  }
  node.dataset.spot = mark
  place(node, spot)
}

function drawPeople(employees, isOff, trips = new Map()) {
  const live = new Set(['boss'])
  const homes = new Map([['boss', BOSS_SEAT]])
  const taken = {}
  let rest = 0
  document.querySelectorAll('.screen').forEach(node => node.classList.remove('on'))
  for (const one of employees) {
    live.add(one.id)
    const isNew = !people.has(one.id)
    if (isNew) $('stage').append(makePerson(one))
    const { node, small, say } = people.get(one.id)
    const isIdle = one.status === 'idle'
    const isTalking = trips.has(one.id) || [...trips.values()].some(trip => trip.to === one.id)
    // 자리는 방마다 명단 순서대로 정해져 있다. 쉬는 자리도 직원마다 다르다.
    const room = ROOMS[one.room] ? one.room : 'dev'
    const index = (taken[room] = (taken[room] ?? -1) + 1)
    // 휴게실이 다 차면 자기 자리에서 쉰다
    const goesToLounge = !isOff && isIdle && one.kind !== 'captain' && rest < ROOMS.lounge.seats.length
    const spot = goesToLounge ? seatOf('lounge', rest) : seatOf(room, index)
    if (one.kind !== 'captain') rest += 1
    homes.set(one.id, spot)
    if (!trips.has(one.id)) walkTo(node, spot)
    node.classList.toggle('idle', isIdle && !isTalking)
    node.classList.toggle('working', one.status === 'working')
    node.classList.toggle('waiting', one.status === 'waiting')
    small.textContent = isOff ? '휴무중' : isIdle ? '' : '일하는 중'
    const words = trips.get(one.id)?.words || one.activity
    say.hidden = !words || (isIdle && !isTalking)
    say.textContent = words
    if (!isIdle) document.querySelector(`.screen[data-seat="${room}-${index}"]`)?.classList.add('on')
  }
  // 모두의 자리가 정해진 뒤에, 말을 건 직원을 상대 옆에 세운다
  const guests = {}
  for (const [id, { to }] of trips) {
    if (!people.has(id) || !homes.has(to)) continue
    guests[to] = (guests[to] ?? -1) + 1
    walkTo(people.get(id).node, besideOf(homes.get(to), guests[to]))
  }
  for (const [id, one] of people) {
    if (live.has(id)) continue
    one.node.remove()
    people.delete(id)
  }
}


function seatOf(room, index) {
  const seats = ROOMS[room].seats
  const [x, y] = seats[index % seats.length]
  const shift = Math.floor(index / seats.length) * 0.5
  return [x + shift, y + shift]
}


// ── 근무 상태 ─────────────────────────────────────────
// PC가 5분마다 status 브랜치에 출근 표시를 남긴다. 표시가 끊기면 휴무로 본다.
const REPO = 'emforhs2002-bit/my-ai-office'
const SOURCES = [
  [`https://api.github.com/repos/${REPO}/contents/status.json?ref=status`, { Accept: 'application/vnd.github.raw+json' }],
  [`https://raw.githubusercontent.com/${REPO}/status/status.json`, {}],
]
const OFF_AFTER = 12 * 60_000
const EVERY = 2 * 60_000
const when = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
let last = null

async function load() {
  for (const [url, headers] of SOURCES) {
    try {
      const res = await fetch(url, { headers, cache: 'no-cache' })
      if (!res.ok) continue
      const data = await res.json()
      // 두 곳의 새로고침 속도가 달라 더 최근 것을 남긴다
      if (!last || data.at >= last.at) last = data
      return true
    } catch { /* 다음 주소에서 읽는다 */ }
  }
  return false
}

async function refresh() {
  const isLoaded = await load()
  if (last) draw(last)
  if (!isLoaded) $('state').textContent = '근무 상태를 불러오지 못했습니다. 잠시 뒤 다시 확인합니다.'
}

function draw({ at: beat, departments, employees }) {
  const isOff = Date.now() - beat > OFF_AFTER
  const people = employees.map(one => ({ ...one, status: isOff ? 'idle' : one.status, activity: '' }))
  const working = people.filter(one => one.status !== 'idle').length
  buildStage(departments)
  drawPeople(people, isOff)
  document.body.classList.toggle('off', isOff)
  $('state').textContent = isOff ? '모두 휴무중' : working ? `${working}명 일하는 중` : '출근해서 쉬는 중'
  $('beat').textContent = `${isOff ? '마지막 근무' : '최근 확인'} ${when.format(beat)}`
  $('list').replaceChildren(...people.map(one => el('li', {}, `${one.nick ? `${one.nick} ` : ''}${one.name}: ${isOff ? '휴무중' : one.status === 'idle' ? '쉬는 중' : '일하는 중'}`)))
}

refresh()
setInterval(() => { if (!document.hidden) refresh() }, EVERY)
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
