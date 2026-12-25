import React, { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'

const gifts = ['/gifts', '/gifts/', '/gifts/index.html'].includes(location.pathname)
const Page = gifts ? lazy(() => import('./components/gifts/GiftsPage')) : lazy(() => import('./App'))

if (gifts) {
  document.title = 'The Fabri Gifts — Personalised AI images, videos and surprise websites'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#09090B')
  document.querySelector('meta[name="description"]')?.setAttribute('content', 'Create a personalised digital gift for a birthday, proposal, festival or any occasion.')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
        <MotionConfig reducedMotion="user">
          <Page />
        </MotionConfig>
      </Suspense>
    </ErrorBoundary>
  </React.StrictMode>,
)
