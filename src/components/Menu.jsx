import { useId, useRef } from 'react'
import Button from './Button.jsx'

// Three-dot menu on the native popover: closes on outside click and Escape.
function Menu({ label, items }) {
  const id = useId()
  const menu = useRef(null)

  // The popover sits in the top layer, so place it under its button in page coordinates.
  function place(event) {
    const box = event.currentTarget.getBoundingClientRect()
    menu.current.style.top = `${box.bottom + window.scrollY + 4}px`
    menu.current.style.left = `${box.right + window.scrollX}px`
  }

  return (
    <>
      <Button variant="dots" aria-label={label} popoverTarget={id} onClick={place}>⋮</Button>
      <div id={id} ref={menu} popover="auto" className="menu">
        {items.map(({ text, danger, onSelect }) => (
          <Button
            key={text}
            variant={danger ? 'expense' : undefined}
            onClick={() => {
              menu.current.hidePopover()
              onSelect()
            }}
          >
            {text}
          </Button>
        ))}
      </div>
    </>
  )
}

export default Menu
