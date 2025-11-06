/**
 * --------------------------------------------
 * @file AdminLTE menu-manager.ts
 * @description Menu manager for AdminLTE with drag and drop sorting, search filtering, and status toggling.
 * @license MIT
 * --------------------------------------------
 */

import { onDOMContentLoaded } from './util/index'

/**
 * ------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------
 */

const DATA_KEY = 'lte.menu-manager'
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_DRAG_START = `dragstart${EVENT_KEY}`
const EVENT_DRAG_END = `dragend${EVENT_KEY}`
const EVENT_DRAG_OVER = `dragover${EVENT_KEY}`
const EVENT_DROP = `drop${EVENT_KEY}`
const EVENT_SEARCH = `search${EVENT_KEY}`
const EVENT_STATUS_TOGGLE = `statusToggle${EVENT_KEY}`

const CLASS_NAME_DRAGGABLE = 'draggable'
const CLASS_NAME_DRAGGING = 'dragging'
const CLASS_NAME_DRAG_OVER = 'drag-over'
const CLASS_NAME_HIDDEN = 'd-none'

const SELECTOR_MENU_MANAGER = '[data-lte-toggle="menu-manager"]'
const SELECTOR_MENU_SEARCH = '[data-lte-menu-search]'
const SELECTOR_MENU_ITEM = '.nav-item'
const SELECTOR_MENU_LINK = '.nav-link'
const SELECTOR_STATUS_TOGGLE = '[data-lte-menu-status]'
const SELECTOR_SIDEBAR_TOGGLE = '[data-lte-toggle="sidebar"]'

/**
 * Class Definition
 * ====================================================
 */

type Config = {
  animationSpeed: number;
  searchDelay: number;
}

const Defaults: Config = {
  animationSpeed: 300,
  searchDelay: 300
}

class MenuManager {
  _element: HTMLElement
  _config: Config
  _searchTimer: number | null = null

  constructor(element: HTMLElement, config: Config) {
    this._element = element
    this._config = { ...Defaults, ...config }
    this.init()
  }

  init(): void {
    this.enableDragAndDrop()
    this.enableSearch()
    this.enableStatusToggle()
    this.handleSidebarToggle()
  }

  enableDragAndDrop(): void {
    const menuItems = this._element.querySelectorAll<HTMLElement>(SELECTOR_MENU_ITEM)

    menuItems.forEach(item => {
      // Make item draggable
      item.draggable = true
      item.classList.add(CLASS_NAME_DRAGGABLE)

      // Add drag start event listener
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer?.setData('text/plain', item.id)
        item.classList.add(CLASS_NAME_DRAGGING)
        const event = new Event(EVENT_DRAG_START)
        this._element.dispatchEvent(event)
      })

      // Add drag end event listener
      item.addEventListener('dragend', () => {
        item.classList.remove(CLASS_NAME_DRAGGING)
        const event = new Event(EVENT_DRAG_END)
        this._element.dispatchEvent(event)
      })

      // Add drag over event listener
      item.addEventListener('dragover', (e) => {
        e.preventDefault()
        this.handleDragOver(e, item)
      })

      // Add drop event listener
      item.addEventListener('drop', (e) => {
        e.preventDefault()
        this.handleDrop(e, item)
      })
    })
  }

  handleDragOver(e: DragEvent, targetItem: HTMLElement): void {
    e.preventDefault()
    const draggingItem = document.querySelector(`.${CLASS_NAME_DRAGGING}`)
    if (!draggingItem || draggingItem === targetItem) return

    const rect = targetItem.getBoundingClientRect()
    const y = e.clientY - rect.top
    const midpoint = rect.height / 2

    const parent = targetItem.parentElement
    if (y < midpoint) {
      parent?.insertBefore(draggingItem, targetItem)
    } else {
      parent?.insertBefore(draggingItem, targetItem.nextSibling)
    }
  }

  handleDrop(e: DragEvent, targetItem: HTMLElement): void {
    const draggingItemId = e.dataTransfer?.getData('text/plain')
    const draggingItem = document.getElementById(draggingItemId!)
    if (!draggingItem || draggingItem === targetItem) return

    const event = new Event(EVENT_DROP)
    this._element.dispatchEvent(event)
  }

  enableSearch(): void {
    const searchInput = this._element.querySelector<HTMLInputElement>(SELECTOR_MENU_SEARCH)
    if (!searchInput) return

    searchInput.addEventListener('input', () => {
      // Debounce search to avoid frequent updates
      if (this._searchTimer) {
        clearTimeout(this._searchTimer)
      }

      this._searchTimer = window.setTimeout(() => {
        const searchTerm = searchInput.value.toLowerCase()
        const menuItems = this._element.querySelectorAll<HTMLElement>(SELECTOR_MENU_ITEM)

        menuItems.forEach(item => {
          const link = item.querySelector<HTMLAnchorElement>(SELECTOR_MENU_LINK)
          const text = link?.textContent?.toLowerCase() || ''

          if (text.includes(searchTerm)) {
            item.classList.remove(CLASS_NAME_HIDDEN)
          } else {
            item.classList.add(CLASS_NAME_HIDDEN)
          }
        })

        const event = new CustomEvent(EVENT_SEARCH, { detail: { searchTerm } })
        this._element.dispatchEvent(event)
      }, this._config.searchDelay)
    })
  }

  enableStatusToggle(): void {
    const toggleButtons = this._element.querySelectorAll<HTMLButtonElement>(SELECTOR_STATUS_TOGGLE)

    toggleButtons.forEach(button => {
      button.addEventListener('click', () => {
        const menuItem = button.closest(SELECTOR_MENU_ITEM)
        if (!menuItem) return

        // Toggle active status
        const link = menuItem.querySelector(SELECTOR_MENU_LINK)
        link?.classList.toggle('active')

        // Toggle button state
        button.classList.toggle('btn-success')
        button.classList.toggle('btn-danger')

        const event = new CustomEvent(EVENT_STATUS_TOGGLE, { detail: { menuItem, active: link?.classList.contains('active') } })
        this._element.dispatchEvent(event)
      })
    })
  }

  handleSidebarToggle(): void {
    // Listen for sidebar toggle events from PushMenu
    const sidebarToggleButtons = document.querySelectorAll(SELECTOR_SIDEBAR_TOGGLE)

    sidebarToggleButtons.forEach(button => {
      button.addEventListener('click', () => {
        // Add a small delay to ensure the sidebar has toggled
        setTimeout(() => {
          this.adjustForSidebarState()
        }, this._config.animationSpeed)
      })
    })

    // Also handle window resize events
    window.addEventListener('resize', () => {
      this.adjustForSidebarState()
    })
  }

  adjustForSidebarState(): void {
    // Check if sidebar is collapsed
    const isCollapsed = document.body.classList.contains('sidebar-collapse') || document.body.classList.contains('sidebar-mini')

    // Adjust menu manager UI based on sidebar state
    if (isCollapsed) {
      this._element.classList.add('sidebar-collapsed')
    } else {
      this._element.classList.remove('sidebar-collapsed')
    }
  }
}

/**
 * ------------------------------------------------------------------------
 * Data Api implementation
 * ------------------------------------------------------------------------
 */

onDOMContentLoaded(() => {
  const menuManagers = document.querySelectorAll<HTMLElement>(SELECTOR_MENU_MANAGER)

  menuManagers.forEach(manager => {
    const config: Config = {
      animationSpeed: Number(manager.dataset.animationSpeed) || Defaults.animationSpeed,
      searchDelay: Number(manager.dataset.searchDelay) || Defaults.searchDelay
    }

    new MenuManager(manager, config)
  })
})

export default MenuManager