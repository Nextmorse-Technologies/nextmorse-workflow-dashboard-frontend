/* Website menu — the top navigation (Home, Package, Product,
 * Contact), rendered from website.sqlite.
 *
 * The menu follows the same pattern as the maintenance packages:
 * the built-in items come from the database (menu_items table, via
 * websiteData.json) and are rendered here; extra items can be
 * added on the site itself when logged in (+Add in the nav, kept
 * in the browser's localStorage, like added packages) — no
 * separate admin panel for the menu.
 *
 * Create AND edit: when logged in, every nav item gets an edit
 * button (✎) next to it. It opens the same form as +Add, pre-
 * filled with that item's label and link; saving updates it.
 * Added items are edited in place in the added list. A built-in
 * item is edited as an override kept in localStorage (see
 * menuData.js) — the database value stays the default, and the
 * × on an edited built-in item clears the override and puts the
 * database value back. Added items keep their × to remove them.
 *
 * Everything stays on the homepage (one-pager): every item just
 * scrolls the page up and down. Home points at #top (the top of
 * the page, id="top" on <body>) instead of reloading index.html.
 * Each item is linked DIRECTLY to the component/section it names:
 * clicking it scrolls the page straight to that section (see
 * scrollToSection below), dynamically, from the menu data — the
 * menu never navigates away to another page.
 *
 * This mounts ON the <ul class="nav navbar-nav" id="main-menu">
 * in index.html, so its <li> items are direct children of the
 * navbar list (the Bootstrap navbar shell — logo, toggler,
 * collapse — stays static HTML). */
import { useEffect, useMemo, useState } from 'react';
import {
  BUILTIN_MENU,
  loadAddedMenuItems,
  loadEditedMenuItems,
  saveAddedMenuItems,
  saveEditedMenuItems,
} from '../menuData.js';
import { useLocale } from '../i18n.js';

/* The one form for both adding and editing a menu item.
 * `initial` is null when adding (empty fields); when editing it
 * carries the item's current label + link, pre-filled. */
function MenuItemForm({ initial, onSave, onCancel }) {
  const { t } = useLocale();
  const [label, setLabel] = useState(initial ? initial.label : '');
  const [href, setHref] = useState(initial ? initial.href : '');
  const valid = label.trim() !== '' && href.trim() !== '';
  const editing = !!initial;

  function submit(e) {
    e.preventDefault();
    if (!valid) return;
    onSave({ label: label.trim(), href: href.trim() });
  }

  return (
    <div className="dropdown-menu show menu-add-panel p-3">
      <form onSubmit={submit}>
        <div className="form-group mb-2">
          <label className="mb-1">{t('Label')}</label>
          <input
            type="text"
            className="form-control form-control-sm"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('e.g. Blog')}
          />
        </div>
        <div className="form-group mb-2">
          <label className="mb-1">{t('Link')}</label>
          <input
            type="text"
            className="form-control form-control-sm"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            placeholder={t('e.g. #blog or https://…')}
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary btn-sm mr-2"
          disabled={!valid}
        >
          {editing ? t('Save') : t('Add menu item')}
        </button>
        <button
          type="button"
          className="btn btn-link btn-sm"
          onClick={onCancel}
        >
          {t('Cancel')}
        </button>
      </form>
    </div>
  );
}

/* Scroll directly to the section a menu item points at.
 * The menu is for scrolling the same homepage, so each item
 * links DIRECTLY to the component/section it names — the click
 * scrolls the page to that section itself, dynamically, rather
 * than relying on the browser's native anchor jump (which does
 * not scroll on some phones). The target is the element whose
 * id matches the item's href fragment (the component's mount
 * or the section itself); the scroll stops just below the
 * sticky header so the section title stays visible, and the
 * URL hash is updated (without a jump) so the section stays
 * shareable. Home (#top) scrolls to the very top. */
function scrollToSection(href) {
  if (!href || !href.startsWith('#')) return;
  const target = href === '#top'
    ? document.body
    : document.querySelector(href);
  if (!target) return;
  const header = document.querySelector('.header');
  const offset = (header ? header.offsetHeight : 0) + 10;
  const top = href === '#top'
    ? 0
    : target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  try {
    window.history.replaceState(null, '', href);
  } catch {
    /* Old browsers / sandboxed frames: the scroll still happened. */
  }
}

export default function Menu({ signedIn }) {
  const { t } = useLocale();
  const [added, setAdded] = useState(() => loadAddedMenuItems());
  const [edited, setEdited] = useState(() => loadEditedMenuItems());
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  /* Which menu item is highlighted. Home starts active because
   * the page loads at the top; Home used to carry `active`
   * permanently (hardcoded at render) so it stayed highlighted
   * whatever section was showing. It now only holds it while the
   * page is actually at the top. */
  const [activeHref, setActiveHref] = useState('#top');

  /* Built-in items with their overrides applied, then the added
   * items after them. */
  const items = useMemo(() => {
    const builtin = BUILTIN_MENU.map((item) => {
      const override = edited[item.id];
      return override ? { ...item, label: override.label, href: override.href } : item;
    });
    return builtin.concat(added);
  }, [added, edited]);

  /* The active item follows the section in view: clicking an
   * item sets it at once, and scrolling moves it to the section
   * whose top has passed just below the sticky header (the last
   * item wins at the very bottom of the page). There is no
   * scrollspy on the page and the only click-to-set-active
   * handler in custom.js targets .header-inner-nav, which is
   * not on the homepage — so the menu owns its own active state.
   * jsdom has no layout (scrollHeight 0), so the scroll math is
   * skipped there and the click handler still sets the item. */
  useEffect(() => {
    function currentSection() {
      const doc = document.documentElement;
      if (!doc || doc.scrollHeight <= window.innerHeight) return null;
      const fragments = items.filter(
        (i) => i.href && i.href.startsWith('#'),
      );
      if (!fragments.length) return null;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 5) {
        return fragments[fragments.length - 1].href;
      }
      const header = document.querySelector('.header');
      const offset = (header ? header.offsetHeight : 80) + 40;
      let current = fragments[0].href;
      for (const item of fragments) {
        let el = null;
        try {
          el = item.href === '#top'
            ? document.body
            : document.querySelector(item.href);
        } catch {
          el = null;
        }
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= window.scrollY + offset) current = item.href;
      }
      return current;
    }
    function onScroll() {
      const next = currentSection();
      if (next) setActiveHref(next);
    }
    /* Deep link (e.g. opening #packages directly): mark its item
     * active on load instead of leaving Home highlighted. */
    if (window.location.hash) onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  function handleAdd({ label, href }) {
    const next = added.concat([
      {
        id: 'added-' + Date.now().toString(36),
        label,
        href,
        added: true,
      },
    ]);
    setAdded(next);
    saveAddedMenuItems(next);
    setShowAdd(false);
  }

  /* Saving an edit: an added item is updated in place in the
   * added list; a built-in item gets an override in localStorage
   * (the database value stays the default). */
  function handleEdit({ label, href }) {
    if (!editing) return;
    if (editing.added) {
      const next = added.map((m) =>
        m.id === editing.id ? { ...m, label, href } : m,
      );
      setAdded(next);
      saveAddedMenuItems(next);
    } else {
      const next = { ...edited, [editing.id]: { label, href } };
      setEdited(next);
      saveEditedMenuItems(next);
    }
    setEditing(null);
  }

  function handleRemove(id) {
    const next = added.filter((m) => m.id !== id);
    setAdded(next);
    saveAddedMenuItems(next);
  }

  /* Clearing an edit on a built-in item puts the database value
   * back (the override is dropped). */
  function handleReset(id) {
    const next = { ...edited };
    delete next[id];
    setEdited(next);
    saveEditedMenuItems(next);
  }

  return (
    <>
      {items.map((item) => {
        const isEditing = !!editing && editing.id === item.id;
        return (
          <li
            key={item.id}
            className={
              'nav-item'
              + (item.href === activeHref ? ' active' : '')
              + (isEditing ? ' dropdown' : '')
            }
          >
            <a
              className="nav-link"
              href={item.href}
              onClick={(e) => {
                /* Link directly to the section: scroll to it
                   ourselves instead of the browser's anchor
                   jump, so it scrolls on every device. */
                e.preventDefault();
                scrollToSection(item.href);
                setActiveHref(item.href);
              }}
            >
              {item.label}
            </a>
            {signedIn && (
              <button
                type="button"
                className="menu-edit"
                onClick={() => {
                  setShowAdd(false);
                  setEditing(item);
                }}
                aria-label={t('Edit menu item')}
                title={t('Edit menu item')}
              >
                &#9998;
              </button>
            )}
            {signedIn && item.added && (
              <button
                type="button"
                className="menu-remove"
                onClick={() => handleRemove(item.id)}
                aria-label={t('Remove menu item')}
                title={t('Remove menu item')}
              >
                &times;
              </button>
            )}
            {signedIn && !item.added && edited[item.id] && (
              <button
                type="button"
                className="menu-remove"
                onClick={() => handleReset(item.id)}
                aria-label={t('Reset menu item')}
                title={t('Reset menu item')}
              >
                &times;
              </button>
            )}
            {signedIn && isEditing && (
              <MenuItemForm
                initial={editing}
                onSave={handleEdit}
                onCancel={() => setEditing(null)}
              />
            )}
          </li>
        );
      })}
      {signedIn && (
        <li className="nav-item dropdown menu-add-item">
          <button
            type="button"
            className="nav-link menu-add-btn"
            onClick={() => {
              setEditing(null);
              setShowAdd((v) => !v);
            }}
            aria-expanded={showAdd}
            aria-label={t('Add menu item')}
            title={t('Add menu item')}
          >
            + {t('Add')}
          </button>
          {showAdd && (
            <MenuItemForm
              initial={null}
              onSave={handleAdd}
              onCancel={() => setShowAdd(false)}
            />
          )}
        </li>
      )}
    </>
  );
}
