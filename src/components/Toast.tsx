import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface ToastData {
  id: number
  message: string
  undo?: () => void | Promise<void>
  error?: boolean
}

type ShowToast = (message: string, undo?: ToastData['undo']) => void
type ShowError = (action: string, err: unknown) => void

const ToastContext = createContext<{ show: ShowToast; showError: ShowError }>({
  show: () => {},
  showError: () => {},
})

// Errors stay up longer: they ask the reader to do something.
const TIMEOUT_MS = 6000
const ERROR_TIMEOUT_MS = 12000

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String(err.message) : String(err)
}

// "Couldn't remove “Dune”." plus the likely fix; a dropped connection is the
// common case, and its raw message ("Failed to fetch") says nothing useful.
// eslint-disable-next-line react-refresh/only-export-components
export function describeError(action: string, err: unknown): string {
  const text = errorText(err)
  const offline = /failed to fetch|network|load failed/i.test(text)
  return `Couldn’t ${action}. ${offline ? 'Check your connection and try again.' : text}`
}

type Notify = (message: string, options?: { priority?: 'normal' | 'high' }) => void

// One toast at a time: a quick action reports what it did and offers Undo.
// Each toast is a manual popover, so it shows in the top layer and stays until
// it times out or is dismissed; screen readers hear it through ariaNotify(),
// or a live region where that isn't supported yet.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const nextId = useRef(1)
  const toastEl = useRef<HTMLDivElement>(null)
  const politeRegion = useRef<HTMLDivElement>(null)
  const urgentRegion = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<Element | null>(null)

  const show = useCallback<ShowToast>((message, undo) => {
    setToast({ id: nextId.current++, message, undo })
  }, [])

  const showError = useCallback<ShowError>((action, err) => {
    setToast({ id: nextId.current++, message: describeError(action, err), error: true })
  }, [])

  const startTimer = useCallback((t: ToastData) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), t.error ? ERROR_TIMEOUT_MS : TIMEOUT_MS)
  }, [])

  useLayoutEffect(() => {
    const el = toastEl.current
    if (!toast || !el) return
    el.showPopover()
    returnFocus.current = document.activeElement
    // Only the visible text is announced, not the button names.
    const text = toast.undo ? `${toast.message} Actions available.` : toast.message
    const notify = (document as Document & { ariaNotify?: Notify }).ariaNotify
    if (notify) notify.call(document, text, { priority: toast.error ? 'high' : 'normal' })
    else {
      const region = (toast.error ? urgentRegion : politeRegion).current
      if (region) {
        region.textContent = ''
        // A fresh insertion, so a repeat of the same message is announced again
        setTimeout(() => (region.textContent = text), 50)
      }
    }
    startTimer(toast)
    return () => window.clearTimeout(timer.current)
  }, [toast, startTimer])

  // Closing a toast you are in puts focus back where you were.
  const dismiss = () => {
    if (toastEl.current?.contains(document.activeElement) && returnFocus.current instanceof HTMLElement && returnFocus.current.isConnected) {
      returnFocus.current.focus()
    }
    setToast(null)
  }

  return (
    <ToastContext.Provider value={{ show, showError }}>
      {children}
      <section className="toast-region" aria-label="Notifications">
        {toast && (
          <div
            ref={toastEl}
            key={toast.id}
            popover="manual"
            className={`toast ${toast.error ? 'toast-error' : ''}`}
            // Hold still while the pointer or keyboard is on it
            onPointerEnter={() => window.clearTimeout(timer.current)}
            onPointerLeave={() => startTimer(toast)}
            onFocus={() => window.clearTimeout(timer.current)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) startTimer(toast)
            }}
          >
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                className="toast-undo"
                onClick={async () => {
                  const undo = toast.undo!
                  dismiss()
                  await undo()
                }}
              >
                Undo
              </button>
            )}
            {toast.error && (
              <button className="toast-undo" onClick={dismiss}>
                Dismiss
              </button>
            )}
          </div>
        )}
        {/* Announcements where ariaNotify() isn't available */}
        <p className="visually-hidden">Screen reader announcements</p>
        <div ref={politeRegion} className="visually-hidden" aria-live="polite" />
        <div ref={urgentRegion} className="visually-hidden" aria-live="assertive" />
      </section>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext).show
}

// eslint-disable-next-line react-refresh/only-export-components
export function useErrorToast() {
  return useContext(ToastContext).showError
}
