/// <reference types="vite/client" />
import React from 'react'
import ReactDOM from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import App from './App'
import { portfolioLocalEnabled } from './data/localPortfolio'
import { FabriV2Preview } from './components/FabriV2Preview'
import './index.css'

const PortfolioAdmin = React.lazy(() => import('./components/PortfolioAdmin').then(file => ({ default: file.PortfolioAdmin })));
const query = new URLSearchParams(window.location.search);
const isLocalAdmin = portfolioLocalEnabled() && query.get('portfolio-admin') === '1';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
    {isLocalAdmin ? <React.Suspense fallback={<p>Opening portfolio admin…</p>}><PortfolioAdmin /></React.Suspense> : import.meta.env.DEV && query.get('preview') === 'fabri-v2' ? <FabriV2Preview /> : <App />}
    </MotionConfig>
  </React.StrictMode>,
)
