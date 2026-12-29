import { listen, pageView } from './utils/analytics'
import { AnalyticsChoice } from './components/AnalyticsChoice'
import './components/InstallApp'
import { track } from './utils/events'
import { motionReduced } from './utils/motion'
import React, { lazy, Suspense, useEffect, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'
import './direction.css'

const loadStudio = () => import('./App')
const StudioPage = lazy(loadStudio)
const loadGifts = () => import('./components/gifts/GiftsPage')
const GiftsPage = lazy(loadGifts)
const HelpPage = lazy(() => import('./help/Help'))

function isGiftsRoute(path: string) {
  return ['/gifts', '/gifts/', '/gifts/index.html'].includes(path)
}

function isStudioRoute(path: string) {
  return path === '/' || path === '/index.html'
}

function isHelpRoute(path: string) {
  return /^\/(?:gifts\/)?(?:faq|terms|privacy|support)(?:\/(?:index\.html)?)?$/.test(path)
}

function applyRouteMeta(gifts: boolean) {
  if (gifts) {
    document.title = 'The Fabri Gifts — Personalised AI images, videos and surprise websites'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#09090B')
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      'Create a personalised digital gift for a birthday, proposal, festival or any occasion.'
    )
    document.documentElement.classList.add('dark')
  } else {
    document.title = 'The Fabri | Websites, AI Images, AI Videos & Automation'
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      'We build custom websites, create AI images and videos, design UI/UX and brand identities, and automate everyday business tasks.'
    )
  }
}

export function RootRouter() {
  const [{ pathname, Page }, setRoute] = useState<{ pathname: string; Page: React.ComponentType }>(() => ({
    pathname: location.pathname,
    Page: isHelpRoute(location.pathname) ? HelpPage : isGiftsRoute(location.pathname) ? GiftsPage : StudioPage,
  }))
  const [phase, setPhase] = useState<'idle' | 'loading' | 'cover' | 'reveal'>('idle')
  const gifts = isGiftsRoute(pathname)
  const help = isHelpRoute(pathname)

  useEffect(listen, [])
  useEffect(() => pageView(pathname), [pathname])

  useEffect(() => {
    if (!help) applyRouteMeta(gifts)
  }, [gifts, help])

  // Keep wheel and trackpad gestures on the browser's native scroll path.
  // Programmatic navigation still uses smooth scrolling when motion is enabled.
  useEffect(() => {
    let current = location.pathname
    let generation = 0
    let timer = 0
    const navigate = async (nextPath: string, push: boolean, hash = '') => {
      const request = ++generation
      window.clearTimeout(timer)
      if (push) history.pushState(null, '', nextPath + hash)
      if (isGiftsRoute(nextPath) === isGiftsRoute(current) && isStudioRoute(nextPath) === isStudioRoute(current)) {
        setPhase('idle')
        current = nextPath
        setRoute(route => ({ ...route, pathname: nextPath }))
        return
      }
      if (!isGiftsRoute(nextPath) && !isStudioRoute(nextPath)) {
        setPhase('idle')
        current = nextPath
        setRoute({ pathname: nextPath, Page: isHelpRoute(nextPath) ? HelpPage : StudioPage })
        return
      }

      // Keep the current page rendered until both the script and its styles
      // are available. Back/Forward must invalidate any older download.
      setPhase('loading')
      const recover = () => {
        if (request !== generation) return
        ++generation
        window.clearTimeout(timer)
        setPhase('idle')
        // Use the destination's own HTML if a stale chunk failed or stalled.
        location.reload()
      }
      timer = window.setTimeout(recover, 10000)
      let Page: React.ComponentType
      try {
        Page = (await (isGiftsRoute(nextPath) ? loadGifts() : loadStudio())).default
      } catch {
        recover()
        return
      }
      if (request !== generation) return
      window.clearTimeout(timer)
      const reduced = motionReduced()
      const commit = () => {
        current = nextPath
        setRoute({ pathname: nextPath, Page })
        window.scrollTo({ top: 0, behavior: 'instant' })
        if (reduced) setPhase('idle')
        else {
          setPhase('reveal')
          // Remove the overlay even if the browser skips animation events.
          timer = window.setTimeout(() => setPhase('idle'), 520)
        }
      }
      if (reduced) commit()
      else {
        setPhase('cover')
        timer = window.setTimeout(commit, 440)
      }
    }

    const onPopState = () => navigate(location.pathname, false)

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const anchor = (e.target as HTMLElement | null)?.closest('a')
      if (!anchor || anchor.hasAttribute('download')) return
      if (anchor.matches('a[href^="https://wa.me/"]')) {
        // Never read or report the prefilled message, recipient or contact fields.
        track('whatsapp_open', anchor.dataset.giftPackage)
        return
      }
      if (anchor.target === '_blank') return
      if (!anchor.closest('.fabri-dock')) {
        const href = anchor.getAttribute('href')
        if (href === '/gifts/' || href === '/gifts') track('nav_gifts')
        if (href === '#services' || href === '/#services') track('nav_services')
        if (href === '#home' || href === '/') track('nav_home')
        if (href === '#callback') track('callback_open')
        if (href === '#occasions' || href === '#packages' || href === '#how-it-works' || href === '#work' || href === '#pricing') {
          track('section_open',href.slice(1))
        }
      }
      let url: URL
      try {
        url = new URL(anchor.href, location.href)
      } catch {
        return
      }
      if (url.origin !== location.origin) return
      // Keep native anchors on the current page. Use the studio transition from Gifts.
      const toServices = isGiftsRoute(location.pathname) && isStudioRoute(url.pathname) && url.hash === '#services'
      if (url.hash && !toServices) return
      if (!isStudioRoute(location.pathname) && !isGiftsRoute(location.pathname)) return
      if (!isGiftsRoute(url.pathname) && !isStudioRoute(url.pathname)) return
      if (url.pathname === location.pathname) {
        e.preventDefault()
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
        window.scrollTo({ top: 0, behavior: motionReduced() ? 'instant' : 'smooth' })
        return
      }
      e.preventDefault()
      navigate(url.pathname, true, url.hash)
    }

    window.addEventListener('popstate', onPopState)
    document.addEventListener('click', onClick)
    return () => {
      ++generation
      window.clearTimeout(timer)
      window.removeEventListener('popstate', onPopState)
      document.removeEventListener('click', onClick)
    }
  }, [])

  const revealing = phase === 'reveal'

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
          <Page />
          <AnalyticsChoice />
        </Suspense>
        {phase === 'loading' && (
          <div role="status" className="fixed inset-x-0 top-0 z-[220] h-0.5 bg-[#D4AF6A] pointer-events-none">
            <span className="sr-only">Loading page…</span>
          </div>
        )}
        {(phase === 'cover' || revealing) && (
          <div aria-hidden="true" className="fixed inset-0 z-[220] pointer-events-none grid grid-cols-5">
            {[0, 1, 2, 3, 4].map(blade => (
              <motion.div
                key={blade}
                initial={{ scaleY: 0 }}
                style={{ originY: revealing ? 0 : 1 }}
                animate={{ scaleY: revealing ? 0 : 1 }}
                transition={{ duration: .36, delay: blade * .032, ease: [.76, 0, .24, 1] }}
                className="h-full w-full bg-[#09090B] border-r border-white/[0.04] last:border-r-0"
              />
            ))}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: revealing ? 0 : 1, scaleX: revealing ? 0 : 1 }}
              transition={{ duration: .28, delay: .08 }}
              className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF6A] to-transparent"
            />
          </div>
        )}
      </MotionConfig>
    </ErrorBoundary>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>,
)
