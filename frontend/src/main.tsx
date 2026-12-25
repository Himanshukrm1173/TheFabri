import { motionReduced, useStudioMotion } from './utils/motion'
import React, { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import { startSmoothScroll } from './utils/smoothScroll'
import './index.css'
import { StudioPreloader } from './components/StudioPreloader'
import { lockHeroForIntro, releaseHeroAfterDelay, clearHeroLock } from './utils/introGate'

const StudioPage = lazy(() => import('./App'))
const GiftsPage = lazy(() => import('./components/gifts/GiftsPage'))
const HelpPage = lazy(() => import('./help/Help'))

function isGiftsRoute(path: string) {
  return ['/gifts', '/gifts/', '/gifts/index.html'].includes(path)
}

function isStudioRoute(path: string) {
  return path === '/' || path === '/index.html'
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

function StudioReady({ notify }: { notify: () => void }) {
  useEffect(notify, [notify])
  return null
}

export function RootRouter() {
  const [ready, setReady] = useState(false)
  const notify = React.useCallback(() => setReady(true), [])
  const [showIntro, setShowIntro] = useState(() => {
    const active = isStudioRoute(location.pathname) && !location.hash && !motionReduced()
    if (active) lockHeroForIntro()
    else clearHeroLock()
    return active
  })
  const dismiss = React.useCallback(() => {
    setShowIntro(false)
    releaseHeroAfterDelay(1000)
  }, [])
  const [pathname, setPathname] = useState(() => location.pathname)
  const [transitioning, setTransitioning] = useState(false)
  const gifts = isGiftsRoute(pathname)
  const help = /^\/(?:gifts\/)?(?:faq|terms|privacy|support)(?:\/(?:index\.html)?)?$/.test(pathname)

  useEffect(() => {
    if (!help) applyRouteMeta(gifts)
  }, [gifts, help])

  const minimalMotion = useStudioMotion()
  useEffect(() => {
    if (!minimalMotion) return startSmoothScroll()
  }, [minimalMotion])

  useEffect(() => {
    let switchTimer = 0
    let settleTimer = 0

    const navigate = (nextPath: string, push: boolean) => {
      if (isGiftsRoute(nextPath) === isGiftsRoute(location.pathname) && isStudioRoute(nextPath) === isStudioRoute(location.pathname)) {
        if (push && nextPath !== location.pathname) history.pushState(null, '', nextPath)
        setPathname(nextPath)
        return
      }
      const reduced = motionReduced()
      if (push) history.pushState(null, '', nextPath)
      if (reduced) {
        setPathname(nextPath)
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        return
      }
      window.clearTimeout(switchTimer)
      window.clearTimeout(settleTimer)
      setTransitioning(true)
      switchTimer = window.setTimeout(() => {
        setPathname(nextPath)
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        settleTimer = window.setTimeout(() => setTransitioning(false), 120)
      }, 320)
    }

    const onPopState = () => navigate(location.pathname, false)

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const anchor = (e.target as HTMLElement | null)?.closest('a')
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      let url: URL
      try {
        url = new URL(anchor.href, location.href)
      } catch {
        return
      }
      if (url.origin !== location.origin || url.hash) return
      if (!isStudioRoute(location.pathname) && !isGiftsRoute(location.pathname)) return
      if (!isGiftsRoute(url.pathname) && !isStudioRoute(url.pathname)) return
      if (url.pathname === location.pathname) {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      e.preventDefault()
      navigate(url.pathname, true)
    }

    window.addEventListener('popstate', onPopState)
    document.addEventListener('click', onClick)
    return () => {
      window.clearTimeout(switchTimer)
      window.clearTimeout(settleTimer)
      window.removeEventListener('popstate', onPopState)
      document.removeEventListener('click', onClick)
    }
  }, [])

  const Page = help ? HelpPage : gifts ? GiftsPage : StudioPage

  return (
    <ErrorBoundary>
      {showIntro && !gifts && <StudioPreloader ready={ready} dismiss={dismiss} />}
      <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
        <MotionConfig reducedMotion="user">
          <Page />
          <StudioReady notify={notify} />
          <AnimatePresence>
            {transitioning && (
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 1 }}
                className="fixed inset-0 z-[220] pointer-events-none grid grid-cols-5"
              >
                {[0, 1, 2, 3, 4].map((blade) => (
                  <motion.div
                    key={blade}
                    initial={{ scaleY: 0, originY: 1 }}
                    animate={{ scaleY: 1, originY: 1 }}
                    exit={{ scaleY: 0, originY: 0 }}
                    transition={{
                      duration: 0.36,
                      delay: blade * 0.032,
                      ease: [0.76, 0, 0.24, 1],
                    }}
                    className="h-full w-full bg-[#09090B] border-r border-white/[0.04] last:border-r-0"
                  />
                ))}
                <motion.div
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0, scaleX: 0 }}
                  transition={{ duration: 0.28, delay: 0.08 }}
                  className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF6A] to-transparent"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </MotionConfig>
      </Suspense>
    </ErrorBoundary>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>,
)
