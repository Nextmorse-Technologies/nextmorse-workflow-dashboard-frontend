import { useMemo, useState } from 'react';
import { useLocale } from '../i18n.js';
import {
  BENEFIT_ITEMS,
  BUILTIN_PACKAGES,
  COMPARISON_ROWS,
  COVER_ITEMS,
  TERMS_ITEMS,
  loadAddedPackages,
  saveAddedPackages,
} from '../maintenancePackagesData.js';

/* Web App Maintenance Packages — the packages component.
 *
 * Used in the dashboard (the CMS view, opened from the CMS button
 * in the header) and, where the frontend uses React, on the
 * nextmorse.com pricing page. Same cards, same comparison, same
 * terms as the PDF and as pricing.html.
 *
 * Signed in, a +Add card appears after the package cards: it opens
 * a form to add another package. Added packages are kept in
 * localStorage (this browser only) and can be removed again from
 * the card. The three built-in packages cannot be removed — they
 * are the standard packages. The comparison table covers the three
 * built-in packages only; an added package appears as a card.
 */

function PackageCard({ pkg, signedIn, onRemove }) {
  const { t, digits } = useLocale();
  const usd =
    pkg.monthlyUsd && pkg.yearlyUsd
      ? `~$${digits(pkg.monthlyUsd)}/month · ~$${digits(pkg.yearlyUsd)}/year`
      : '';
  return (
    <div className="col-md-4 pb-3 pb-md-0">
      <div className={'pricing' + (pkg.featured ? ' active' : '')}>
        <h4 className="pricing-title">{pkg.name}</h4>
        <p className="mb-0">{pkg.description}</p>
        <div className="pricing-price">
          <div className="monthly-price">
            NRS <strong>{digits(pkg.monthlyNpr.toLocaleString('en-US'))}</strong>/{t('month')}
          </div>
          <div className="yearly-price">
            NRS <strong>{digits(pkg.yearlyNpr.toLocaleString('en-US'))}</strong>/{t('year')}
          </div>
        </div>
        {usd && <p className="mb-0">{usd}</p>}
        <ul className="list-unstyled pricing-list">
          {pkg.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <a href="/contact.html" className="btn btn-light-round btn-round">
          {t('Select Plan')}
          <i className="fas fa-arrow-right pl-3"></i>
        </a>
        {signedIn && pkg.added && (
          <button
            type="button"
            className="btn btn-link btn-sm text-danger d-block mx-auto mt-2"
            onClick={() => onRemove(pkg.id)}
          >
            {t('Remove')}
          </button>
        )}
      </div>
    </div>
  );
}

function AddPackageForm({ onAdd, onCancel }) {
  const { t } = useLocale();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyNpr, setMonthlyNpr] = useState('');
  const [yearlyNpr, setYearlyNpr] = useState('');
  const [monthlyUsd, setMonthlyUsd] = useState('');
  const [yearlyUsd, setYearlyUsd] = useState('');
  const [features, setFeatures] = useState('');
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    const monthly = Number(monthlyNpr);
    const yearly = Number(yearlyNpr);
    if (!name.trim()) {
      setError(t('Give the package a name.'));
      return;
    }
    if (!monthlyNpr.trim() || Number.isNaN(monthly) || monthly <= 0) {
      setError(t('Give a monthly price in NPR.'));
      return;
    }
    if (!yearlyNpr.trim() || Number.isNaN(yearly) || yearly <= 0) {
      setError(t('Give a yearly price in NPR.'));
      return;
    }
    const featureList = features
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);
    onAdd({
      id: 'added-' + Date.now().toString(36),
      name: name.trim(),
      description: description.trim(),
      monthlyNpr: monthly,
      yearlyNpr: yearly,
      monthlyUsd: monthlyUsd.trim() ? Number(monthlyUsd) : null,
      yearlyUsd: yearlyUsd.trim() ? Number(yearlyUsd) : null,
      featured,
      features: featureList,
      added: true,
    });
  }

  return (
    <div className="col-md-4 pb-3 pb-md-0">
      <div className="pricing">
        <h4 className="pricing-title">{t('Add a package')}</h4>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>{t('Package name')}</label>
            <input
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>{t('Description')}</label>
            <textarea
              className="form-control"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="form-row">
            <div className="form-group col-6">
              <label>{t('Monthly price (NPR)')}</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={monthlyNpr}
                onChange={(e) => setMonthlyNpr(e.target.value)}
              />
            </div>
            <div className="form-group col-6">
              <label>{t('Yearly price (NPR)')}</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={yearlyNpr}
                onChange={(e) => setYearlyNpr(e.target.value)}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group col-6">
              <label>{t('Monthly price (USD, optional)')}</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={monthlyUsd}
                onChange={(e) => setMonthlyUsd(e.target.value)}
              />
            </div>
            <div className="form-group col-6">
              <label>{t('Yearly price (USD, optional)')}</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={yearlyUsd}
                onChange={(e) => setYearlyUsd(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label>{t('Features (one per line)')}</label>
            <textarea
              className="form-control"
              rows={3}
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
            />
          </div>
          <div className="form-group form-check">
            <input
              type="checkbox"
              className="form-check-input"
              id="add-package-featured"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <label className="form-check-label" htmlFor="add-package-featured">
              {t('Featured package')}
            </label>
          </div>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className="btn btn-primary btn-round mr-2">
            {t('Add package')}
          </button>
          <button type="button" className="btn btn-light-round btn-round" onClick={onCancel}>
            {t('Cancel')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function MaintenancePackages({ signedIn }) {
  const { t } = useLocale();
  const [added, setAdded] = useState(() => loadAddedPackages());
  const [showAdd, setShowAdd] = useState(false);
  const packages = useMemo(() => BUILTIN_PACKAGES.concat(added), [added]);

  function handleAdd(pkg) {
    const next = added.concat([pkg]);
    setAdded(next);
    saveAddedPackages(next);
    setShowAdd(false);
  }

  function handleRemove(id) {
    const next = added.filter((p) => p.id !== id);
    setAdded(next);
    saveAddedPackages(next);
  }

  return (
    <>
      <section className="space-ptb">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-sm-12">
              <div className="section-title text-center">
                <h2>
                  <span className="text-primary">{t('Web App Maintenance Packages')}</span>
                </h2>
                <p>
                  {t('Keep your custom PHP web app secure, updated, and hassle-free.')}
                </p>
              </div>
            </div>
          </div>
          <div className="row mt-5 mt-md-5">
            {packages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                signedIn={signedIn}
                onRemove={handleRemove}
              />
            ))}
            {signedIn && !showAdd && (
              <div className="col-md-4 pb-3 pb-md-0">
                <div
                  className="pricing text-center d-flex flex-column align-items-center justify-content-center"
                  style={{ minHeight: '100%', borderStyle: 'dashed', cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  onClick={() => setShowAdd(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setShowAdd(true);
                  }}
                >
                  <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>+</div>
                  <h4 className="pricing-title mt-2">{t('Add package')}</h4>
                  <p className="mb-0">{t('Add another maintenance package.')}</p>
                </div>
              </div>
            )}
            {signedIn && showAdd && (
              <AddPackageForm onAdd={handleAdd} onCancel={() => setShowAdd(false)} />
            )}
          </div>
        </div>
      </section>

      <section className="space-ptb bg-light">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-sm-12">
              <div className="section-title text-center">
                <h2>
                  <span className="text-primary">{t('Compare Maintenance Packages')}</span>
                </h2>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-sm-12">
              <div className="table-responsive">
                <table className="table table-bordered text-center">
                  <thead>
                    <tr>
                      <th className="text-left">{t('Feature')}</th>
                      {BUILTIN_PACKAGES.map((p) => (
                        <th key={p.id}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature}>
                        <td className="text-left">{row.feature}</td>
                        {row.values.map((v, i) => (
                          <td key={BUILTIN_PACKAGES[i].id}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="row mt-5">
            <div className="col-md-6">
              <h4>{t('What These Packages Cover')}</h4>
              <ul className="list-unstyled">
                {COVER_ITEMS.map((item) => (
                  <li key={item}>
                    <i className="fas fa-check text-primary pr-2"></i>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-md-6">
              <h4>{t('Benefits for Organizations')}</h4>
              <ul className="list-unstyled">
                {BENEFIT_ITEMS.map((item) => (
                  <li key={item}>
                    <i className="fas fa-check text-primary pr-2"></i>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="row mt-4">
            <div className="col-sm-12">
              <h4>{t('Terms & Conditions in Brief')}</h4>
              <ul className="list-unstyled">
                {TERMS_ITEMS.map((term) => (
                  <li key={term.title}>
                    <strong>{term.title}:</strong> {term.text}
                  </li>
                ))}
              </ul>
              <p className="mb-0">
                {t('Questions? Write to')}{' '}
                <a href="mailto:nextmorse@gmail.com">nextmorse@gmail.com</a>{' '}
                {t('or call')}{' '}
                <a href="tel:+9779843714666">+977-9843714666</a>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
