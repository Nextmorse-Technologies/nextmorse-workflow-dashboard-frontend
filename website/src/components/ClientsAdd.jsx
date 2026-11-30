import { useState } from 'react';
import { useLocale } from '../i18n.js';
import {
  loadAddedClients,
  saveAddedClients,
  normaliseClientUrl,
  appendClientToCarousel,
  removeClientFromCarousel,
  refreshClientsCarousel,
} from '../clientsData.js';

/* +Client — the button in the homepage Clients section that adds
 * another client (signed in only, same pattern as the packages
 * +Add). The 8 built-in client logos stay as they are (static
 * HTML in index.html); this only adds more, kept in localStorage
 * (this browser only) and appended to the carousel.
 *
 * The form asks for the client name, its website URL and a logo
 * URL (optional — paste an image URL, or a path in the repo such
 * as images/client-logo/light/9.png; without one the name shows
 * as text). An added client can be removed again from the list
 * below the button; the built-in logos cannot be removed. */

function AddClientForm({ onAdd, onCancel }) {
  const { t } = useLocale();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError(t('Give the client a name.'));
      return;
    }
    const cleanUrl = normaliseClientUrl(url);
    if (!cleanUrl) {
      setError(t('Give a website URL.'));
      return;
    }
    onAdd({
      id: 'added-' + Date.now().toString(36),
      name: name.trim(),
      url: cleanUrl,
      logoUrl: logoUrl.trim(),
    });
  }

  return (
    <form onSubmit={submit} className="text-left mt-2">
      <div className="form-group mb-2">
        <label className="text-white mb-1">{t('Client name')}</label>
        <input
          type="text"
          className="form-control"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('Client name')}
        />
      </div>
      <div className="form-group mb-2">
        <label className="text-white mb-1">{t('Website URL')}</label>
        <input
          type="text"
          className="form-control"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
        />
      </div>
      <div className="form-group mb-2">
        <label className="text-white mb-1">{t('Logo URL (optional)')}</label>
        <input
          type="text"
          className="form-control"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="images/client-logo/light/9.png"
        />
      </div>
      {error && <p className="text-danger mb-2">{error}</p>}
      <button type="submit" className="btn btn-primary-round btn-round text-white mr-2">
        {t('Add')}
      </button>
      <button type="button" className="btn btn-link text-white" onClick={onCancel}>
        {t('Cancel')}
      </button>
    </form>
  );
}

export default function ClientsAdd({ signedIn }) {
  const { t } = useLocale();
  const [added, setAdded] = useState(() => loadAddedClients());
  const [showForm, setShowForm] = useState(false);

  /* Signed out, nothing shows — same gate as the packages +Add. */
  if (!signedIn) return null;

  function handleAdd(client) {
    const next = added.concat([client]);
    setAdded(next);
    saveAddedClients(next);
    appendClientToCarousel(client);
    refreshClientsCarousel();
    setShowForm(false);
  }

  function handleRemove(clientId) {
    const next = added.filter((c) => c.id !== clientId);
    setAdded(next);
    saveAddedClients(next);
    removeClientFromCarousel(clientId);
    refreshClientsCarousel();
  }

  return (
    <div className="clients-add mt-2">
      {!showForm && (
        <button
          type="button"
          className="btn btn-outline-light btn-round"
          onClick={() => setShowForm(true)}
        >
          + {t('Add Client')}
        </button>
      )}
      {showForm && (
        <AddClientForm
          onAdd={handleAdd}
          onCancel={() => setShowForm(false)}
        />
      )}
      {added.length > 0 && (
        <div className="mt-2">
          {added.map((c) => (
            <span key={c.id} className="text-white mr-3">
              {c.name}
              {' '}
              <button
                type="button"
                className="btn btn-link btn-sm text-danger p-0"
                onClick={() => handleRemove(c.id)}
              >
                {t('Remove')}
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
