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

function card(game: Game, lead: boolean) {
  const cover = el('img')
  cover.src = `/covers/${game.name}.webp`
  cover.alt = ''
  cover.addEventListener('error', () => cover.remove())

  const play = el('a', 'play', 'Play')
  play.href = `/${game.name}/`
  play.setAttribute('aria-label', `Play ${game.title}`)

  const text = el('div', lead ? 'text wrap' : 'text',
    el('h2', '', game.title),
    el('p', '', game.tagline),
    el('ul', 'tags', ...game.tags.map((tag) => el('li', '', tag))),
    play,
  )
  return el('article', lead ? 'game lead' : 'game', cover, text)
}

const main = document.querySelector<HTMLElement>('#games')!

try {
  const response = await fetch('/data/games.json')
  if (!response.ok) throw new Error(`The list of games answered ${response.status}.`)
  const games: Game[] = await response.json()
  games.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
  const [lead, ...others] = games
  if (lead) main.append(card(lead, true))
  else main.append(el('p', 'wrap note', 'No games are up at the moment.'))
  if (others.length) main.append(el('div', 'wrap grid', ...others.map((game) => card(game, false))))
} catch (error) {
  console.error(error)
  main.append(el('p', 'wrap note', 'The list of games didn’t load. Refresh the page to try again.'))
}
main.removeAttribute('aria-busy')
