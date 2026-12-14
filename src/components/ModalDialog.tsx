import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  /** Heading text shown next to the X button. */
  title: ReactNode
  titleId: string
  /** While true (e.g. saving), Escape, backdrop clicks and the X button do nothing. */
  closeDisabled?: boolean
  className?: string
  children: ReactNode
}

/**
 * Shared modal built on the native <dialog> + showModal(), used for the day modal,
 * the coach sign-in and the add/edit form. Stacked dialogs (form above day modal) are
 * handled by the browser's top layer: Escape and backdrop clicks reach only the topmost.
 *
 * Closing paths all end in the dialog's native "close" event, which calls onClose:
 *   1. X button  2. click/tap on the ::backdrop  3. Escape (native "cancel")
 * Content is rendered only while open, so forms start fresh each time.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  titleId,
  closeDisabled = false,
  className = '',
  children,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const pointerDownOnBackdrop = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      openerRef.current = document.activeElement as HTMLElement | null
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const requestClose = () => {
    if (!closeDisabled) dialogRef.current?.close()
  }

  const handleClose = () => {
    onClose()
    // Return focus to whatever opened the dialog (a day button, "עריכה", ...).
    openerRef.current?.focus?.()
    openerRef.current = null
  }

  // The dialog has no padding and its content fills it, so a pointer event whose target
  // is the <dialog> element itself can only come from the backdrop. Requiring pointerdown
  // and click both on the backdrop avoids closing when a text selection ends outside.
  const isBackdrop = (target: EventTarget) => target === dialogRef.current

  return (
    <dialog
      ref={dialogRef}
      className={`modal ${className}`.trim()}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={(e) => {
        if (closeDisabled) e.preventDefault()
      }}
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = isBackdrop(e.target)
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && isBackdrop(e.target)) requestClose()
        pointerDownOnBackdrop.current = false
      }}
    >
      {open && (
        <div className="modal-inner">
          <header className="modal-header">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="סגירה"
              title="סגירה"
              disabled={closeDisabled}
              onClick={requestClose}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      )}
    </dialog>
  )
}
