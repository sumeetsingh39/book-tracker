import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Self-hosted fonts (SIL OFL): Fraunces for display and Schibsted Grotesk for
// labels and dates come from Fontsource and load only the subsets a page uses.
// Libron, the text face, is in src/assets/fonts (see App.css).
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import App from './App.tsx'
import { ToastProvider } from './components/Toast'

// Menus and toasts are popovers. Browsers from before popover support
// (Safari before 17, for one) fetch a polyfill; everyone else skips it.
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('@oddbird/popover-polyfill')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
)
