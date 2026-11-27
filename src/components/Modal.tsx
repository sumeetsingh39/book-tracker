import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from '@phosphor-icons/react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

// <dialog closedby="any"> closes on a click outside where supported (not yet
// Safari); elsewhere this does the same with pointer events.
const nativeLightDismiss = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype

const outside = (e: React.PointerEvent, el: HTMLElement) => {
  // The pointer position, not e.target: the dialog is also the target for its
  // own padding, so a target check would close on those clicks.
  const r = el.getBoundingClientRect()
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
}

// A native modal <dialog>: the browser makes the page inert, keeps focus
// inside, closes on Esc or the back gesture, and returns focus to whatever
// opened it.
export function Modal({ open, onClose, title, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedOutside = useRef(false)
  const openRef = useRef(open)
  // Author cards each carry several modals: create the <dialog> only once one
  // is first opened, not for every card on the page.
  const [created, setCreated] = useState(open)
  if (open && !created) setCreated(true)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // React handles autoFocus in script before this runs, so showModal()
      // would win; fields mark themselves with data-autofocus instead.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && dialog.open) dialog.close()
  }, [open, created])

  if (!created) return null

  return createPortal(
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as object)}
      // Esc, back gesture or click outside: let the owner close it. A close
      // the owner asked for (open is already false) needs nothing more.
      onClose={() => openRef.current && onClose()}
      onPointerDown={(e) => {
        if (!nativeLightDismiss) pressedOutside.current = outside(e, e.currentTarget)
      }}
      onPointerUp={(e) => {
        // Press and release both outside, so a text selection dragged onto the
        // backdrop doesn't close it.
        if (!nativeLightDismiss && pressedOutside.current && outside(e, e.currentTarget)) e.currentTarget.close()
      }}
    >
      {/* Unmounted when closed, so a form reopens empty */}
      {open && (
        <>
          <div className="modal-header">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              <X weight="light" aria-hidden />
            </button>
          </div>
          <div className="modal-body">{children}</div>
        </>
      )}
    </dialog>,
    document.body,
  )
}
