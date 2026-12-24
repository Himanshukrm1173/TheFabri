import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'

const gifts = ['/gifts', '/gifts/', '/gifts/index.html'].includes(location.pathname)
const Page = gifts ? lazy(() => import('./components/gifts/GiftsPage')) : lazy(() => import('./App'))

if (gifts) {
  document.title = 'The Fabri Gifts — Personalised AI images, videos and surprise websites'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#190d18')
  document.querySelector('meta[name="description"]')?.setAttribute('content', 'Create a personalised digital gift for a birthday, proposal, festival or any occasion.')
  document.querySelectorAll('link[rel="canonical"], link[hreflang]').forEach(link => link.setAttribute('href', 'https://thefabri.com/gifts/'))
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<div className={gifts ? 'min-h-screen bg-[#190d18]' : 'min-h-screen bg-black'} />}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  </React.StrictMode>,
)
