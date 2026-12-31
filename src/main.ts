import '@fontsource-variable/onest'
import '@fontsource-variable/tektur'
import './style.css'

interface Game {
  /** Also its address (/<name>/) and its cover (/covers/<name>.webp) */
  name: string
  title: string
  tagline: string
  tags: string[]
  order: number
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: (Node | string)[]) {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

const paths = {
  play: 'M6 3v18l15-9z',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  star: 'M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
}

function icon(name: keyof typeof paths) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', paths[name])
  path.setAttribute('fill', ['play', 'star'].includes(name) ? 'currentColor' : 'none')
  svg.append(path)
  return svg
}

function cover(game: Game, featured = false) {
  const image = el('img')
  image.alt = ''
  image.loading = featured ? 'eager' : 'lazy'
  image.addEventListener('error', () => image.remove())
  image.src = `/covers/${game.name}.webp`
  return image
}

function tags(game: Game) {
  return el('ul', 'tags', ...game.tags.map(tag => el('li', '', tag)))
}

function feature(games: Game[]) {
  const slide = el('div', 'slide')
  slide.setAttribute('aria-live', 'polite')
  slide.setAttribute('aria-atomic', 'true')
  const section = el('section', 'feature', slide)
  section.setAttribute('aria-label', 'Featured games')
  let current = 0

  // Stack the descriptions so changing games never moves the controls.
  const descriptions = games.map(game => {
    const play = el('a', 'play', icon('play'), 'Play now')
    play.href = `/${game.name}/`
    play.setAttribute('aria-label', `Play ${game.title}`)
    return el('div', 'copy',
      el('div', 'label', icon('star'), 'Featured game'),
      el('h2', '', game.title), el('p', '', game.tagline), tags(game), play)
  })
  slide.append(...descriptions)
  function show(index: number) {
    current = (index + games.length) % games.length
    slide.querySelector('img')?.remove()
    slide.prepend(cover(games[current], true))
    descriptions.forEach((copy, i) => copy.classList.toggle('inactive', i !== current))
    indicators.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)))
  }

  const indicators = games.map((game, i) => {
    const button = el('button', 'dot')
    button.setAttribute('aria-label', `Feature ${game.title}`)
    button.onclick = () => show(i)
    return button
  })
  if (games.length > 1) {
    const previous = el('button', 'round', icon('previous'))
    const next = el('button', 'round', icon('next'))
    previous.setAttribute('aria-label', 'Previous game')
    next.setAttribute('aria-label', 'Next game')
    previous.onclick = () => show(current - 1)
    next.onclick = () => show(current + 1)
    section.append(el('div', 'controls', ...indicators, previous, next))
  }
  show(0)
  return section
}

function card(game: Game) {
  const link = el('a', 'card', el('div', 'art', cover(game)),
    el('div', 'details', el('h3', '', game.title, icon('arrow')),
      el('p', '', game.tagline), tags(game)))
  link.href = `/${game.name}/`
  link.setAttribute('aria-label', `Play ${game.title}`)
  return link
}

function library(games: Game[]) {
  const grid = el('div', 'grid')
  const count = el('span', 'count')
  count.setAttribute('aria-live', 'polite')
  const filters = el('div', 'filters')
  const groups: Record<string, RegExp> = {
    All: /.*/,
    Multiplayer: /multiplayer|co-op|party game|\d+ players/i,
    Solo: /single player|^1 to |^solo$/i,
    Mobile: /phones|mobile/i,
  }
  const cards = games.map(card)
  grid.append(...cards)
  for (const [name, pattern] of Object.entries(groups)) {
    const matches = games.map(game => name === 'All' || game.tags.some(tag => pattern.test(tag)))
    if (!matches.includes(true)) continue
    const button = el('button', '', name)
    button.onclick = () => {
      for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter === button))
      cards.forEach((node, i) => node.hidden = !matches[i])
      count.textContent = String(matches.filter(Boolean).length)
    }
    filters.append(button)
  }
  filters.querySelector('button')!.click()
  return el('section', 'library', el('div', 'toolbar', el('h2', '', 'Game library', count), filters), grid)
}

const main = document.querySelector<HTMLElement>('#games')!
main.className = 'wrap'
try {
  const response = await fetch('/data/games.json')
  if (!response.ok) throw new Error(`Game list returned ${response.status}`)
  const games: Game[] = await response.json()
  games.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
  if (games.length) main.append(feature(games))
  if (games.length > 1) main.append(library([...games.slice(1), games[0]]))
  if (!games.length) main.append(el('p', 'note', 'No games are up at the moment.'))
} catch (error) {
  console.error(error)
  main.append(el('p', 'note', 'The games didn’t load. Refresh the page to try again.'))
}
main.removeAttribute('aria-busy')
