import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, DotsThree } from '@phosphor-icons/react'

export interface MenuAction {
  label: string
  onSelect: () => void
  danger?: boolean
  checked?: boolean // set (true or false) for one of a set of choices; ticked when true
  group?: string // consecutive items sharing this name form a labelled group of choices
  divider?: boolean // separator above this item
}

interface ActionMenuProps {
  label: string // accessible name, e.g. "Actions for Dune"
  actions: MenuAction[]
  icon?: ReactNode // defaults to ⋯
  buttonClassName?: string
}

const supportsFocusgroup = typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype
const supportsAnchoring = typeof CSS !== 'undefined' && CSS.supports('position-area: block-end')

const itemsOf = (menu: HTMLElement) =>
  [...menu.querySelectorAll<HTMLButtonElement>('button')].filter((b) => !b.disabled)

// Without CSS anchor positioning (Firefox, for now), place the menu from
// script: below the button and leftward from its right edge, flipping up when
// the screen's bottom is too close and shifting right at the left edge.
function place(trigger: HTMLElement, menu: HTMLElement) {
  const b = trigger.getBoundingClientRect()
  const m = menu.getBoundingClientRect()
  const gap = 6
  const edge = 8
  const below = b.bottom + gap
  const top = below + m.height > innerHeight - edge && b.top - gap - m.height > edge ? b.top - gap - m.height : below
  const left = Math.min(Math.max(b.right - m.width, edge), innerWidth - edge - m.width)
  menu.style.top = `${top}px`
  menu.style.left = `${left}px`
}

// A row's actions behind one ⋯ button, so every row keeps the same footprint.
// The list is a popover: it renders in the top layer (never clipped by a card
// or covered by the tab bar), and the browser handles Esc, clicking outside
// and returning focus to the button.
export function ActionMenu({ label, actions, icon, buttonClassName = 'book-menu-button' }: ActionMenuProps) {
  const id = useId()
  const menuId = `menu${id}`
  const triggerId = `menu-trigger${id}`
  const anchor = `--menu${id.replace(/[^\w-]/g, '')}`
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const enterOnOpen = useRef(false)

  useEffect(() => {
    const el = menu.current
    if (!el) return
    const reposition = () => trigger.current && place(trigger.current, el)
    const onToggle = (e: Event) => {
      const isOpen = (e as ToggleEvent).newState === 'open'
      setOpen(isOpen)
      if (isOpen && !supportsAnchoring) {
        reposition()
        addEventListener('scroll', reposition, { capture: true, passive: true })
        addEventListener('resize', reposition, { passive: true })
      } else {
        removeEventListener('scroll', reposition, { capture: true })
        removeEventListener('resize', reposition)
      }
      // A keyboard open goes into the menu; a pointer open leaves focus on the button.
      if (isOpen && enterOnOpen.current) itemsOf(el)[0]?.focus()
      enterOnOpen.current = false
    }
    el.addEventListener('toggle', onToggle)
    return () => {
      el.removeEventListener('toggle', onToggle)
      removeEventListener('scroll', reposition, { capture: true })
      removeEventListener('resize', reposition)
    }
  }, [])

  const close = (fromPointer: boolean) => {
    // Back to the button first, without a focus ring after a tap or click.
    trigger.current?.focus({ focusVisible: !fromPointer } as FocusOptions)
    menu.current?.hidePopover()
  }

  // Arrow keys, Home and End move between items. Native focusgroup does this
  // where supported; this covers the rest.
  const onMenuKey = (e: React.KeyboardEvent) => {
    if (supportsFocusgroup || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !menu.current) return
    const items = itemsOf(menu.current)
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      e.key === 'Home' ? 0
      : e.key === 'End' ? items.length - 1
      : (current + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
    e.preventDefault()
    items[next]?.focus()
  }

  const item = (a: MenuAction) => (
    <button
      key={a.label}
      type="button"
      // Choices always state their role; plain items get theirs from focusgroup when it exists
      role={a.checked !== undefined ? 'menuitemradio' : supportsFocusgroup ? undefined : 'menuitem'}
      aria-checked={a.checked}
      className={a.danger ? 'book-menu-danger' : undefined}
      onPointerMove={(e) => e.currentTarget.focus({ focusVisible: false } as FocusOptions)}
      onClick={(e) => {
        const fromPointer = e.detail !== 0
        a.onSelect()
        // Leave a changed tick in view for a moment before closing
        if (a.checked !== undefined) setTimeout(() => close(fromPointer), 300)
        else close(fromPointer)
      }}
    >
      {a.label}
      {a.checked && <Check weight="bold" className="book-menu-check" aria-hidden />}
    </button>
  )

  // Consecutive items with the same group name sit in one labelled group.
  const rows: ReactNode[] = []
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i]
    if (a.divider && i > 0) rows.push(<hr key={`hr-${a.label}`} className="book-menu-sep" />)
    if (a.group) {
      const members = []
      while (i < actions.length && actions[i].group === a.group) members.push(actions[i++])
      i--
      rows.push(
        <div key={`group-${a.group}`} role="group" aria-label={a.group}>
          {members.map(item)}
        </div>,
      )
    } else rows.push(item(a))
  }

  return (
    <span className="book-menu" style={{ ['--menu-anchor' as string]: anchor }}>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        className={buttonClassName}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        popoverTarget={menuId}
        onClick={(e) => {
          enterOnOpen.current = e.detail === 0 // Enter or Space, not a pointer
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' || !menu.current) return
          e.preventDefault()
          if (open) itemsOf(menu.current)[0]?.focus()
          else {
            enterOnOpen.current = true
            menu.current.showPopover()
          }
        }}
      >
        {icon ?? <DotsThree weight="bold" aria-hidden />}
      </button>
      {/* Right after its button, so browsers add no implicit aria-details */}
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        className="book-menu-list"
        onBlur={(e) => {
          // Tab out of the menu closes it
          const to = e.relatedTarget as Node | null
          if (to && !menu.current?.contains(to) && to !== trigger.current) menu.current?.hidePopover()
        }}
      >
        <div
          {...({ focusgroup: 'menu nomemory' } as object)}
          role={supportsFocusgroup ? undefined : 'menu'}
          aria-labelledby={triggerId}
          onKeyDown={onMenuKey}
        >
          {rows}
        </div>
      </div>
    </span>
  )
}
