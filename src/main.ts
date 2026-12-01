import './styles.css'
import { mountHero } from './hero'
import { mountSections, sectionsMarkup } from './sections'
import { onFirstVisible } from './motion'

const hero = document.querySelector<HTMLElement>('#hero')
if (hero) mountHero(hero)

const main = document.querySelector<HTMLElement>('#sections')
if (main) {
  main.innerHTML = sectionsMarkup()
  mountSections(main)
}

/* The top bar wraps on narrow screens, so the hero cannot assume its height. */
const topbar = document.querySelector<HTMLElement>('.topbar')
if (topbar) {
  const syncTopbarHeight = () => {
    document.documentElement.style.setProperty('--topbar-h', `${Math.ceil(topbar.getBoundingClientRect().height)}px`)
  }
  syncTopbarHeight()
  new ResizeObserver(syncTopbarHeight).observe(topbar)
  document.fonts.ready.then(syncTopbarHeight)
}

/* Nav: mark the band you are currently in. */
const links = [...document.querySelectorAll<HTMLAnchorElement>('.topbar nav a')]
for (const link of links) {
  const target = document.querySelector(link.getAttribute('href') ?? '')
  if (!target) continue
  new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        for (const l of links) l.setAttribute('aria-current', String(l === link))
      }
    }
  }, { threshold: 0.3 }).observe(target)
}

/* Keep the deep link honest: reflect the band in the URL without a jump. */
const contact = document.querySelector('#contact')
if (contact) onFirstVisible(contact, () => { /* reserved for analytics-free milestones */ }, 0.5)
