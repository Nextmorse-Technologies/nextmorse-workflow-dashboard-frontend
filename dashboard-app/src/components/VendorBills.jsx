import { useEffect, useState } from 'react';
import { friendlyError } from '../api.js';
import { useLocale } from '../i18n.js';
import { dateLabel } from '../dates.js';
import { SortHeader, useTableSort } from '../sort.js';
import { statusBadge } from './Invoices.jsx';

/* The Laravel /billing/vendors page, from the API — and it follows
   the shared Fiscal year picker, like the register tabs. The open
   vendor bills, what is still owed, and what suppliers have been
   paid are all filtered to the picked fiscal year ('all' shows
   every year, as before). The paid totals are computed here from
   the invoice list with the server's own rule, so the year filter
   can apply: Finance::supplierTotals() counts paid money-out
   invoices only — kind paid_rent / paid_utility / paid_salary /
   paid_supplier, plus paid_babal / paid_receipt rows billed by
   Babal.Host — grouped by supplier, with the RPM utility rows
   folded into Real Property Management. A paid received bill is
   NOT money out, so it never lands in the paid totals, on the
   server or here. Verified against the live page: all-years gives
   exactly 23 payees and NPR 2,550,462.50. */
export const MONEY_OUT_KINDS = ['paid_rent', 'paid_utility', 'paid_salary', 'paid_supplier'];
export const RPM_UTILITY_LABEL = 'Utility Payment — 9851073311';
export const RPM_NAME = 'Real Property Management Services Pvt. Ltd.';

export function isMoneyOut(inv) {
  return ((inv.kind === 'paid_babal' || inv.kind === 'paid_receipt') && inv.client_name === 'Babal.Host') ||
    MONEY_OUT_KINDS.includes(inv.kind);
}

export function paidSupplierTotals(invoices, fy) {
  const byName = {};
  const counts = {};
  (invoices || []).forEach((inv) => {
    if (!isMoneyOut(inv) || inv.status !== 'Paid') return;
    if (fy && fy !== 'all' && inv.fiscal_year !== fy) return;
    let name = inv.client_name || 'Unknown';
    if (inv.kind === 'paid_utility' && name === RPM_UTILITY_LABEL) name = RPM_NAME;
    byName[name] = Math.round(((byName[name] || 0) + (Number(inv.amount_npr) || 0)) * 100) / 100;
    counts[name] = (counts[name] || 0) + 1;
  });
  const rows = Object.entries(byName)
    .map(([name, total]) => ({ name, total, count: counts[name] }))
    .sort((a, b) => b.total - a.total);
  return rows;
}

/* Income and expenses by category for one fiscal year — one row
   per category, in a single table. Income is grouped by client
   (a Paid sent invoice's client); expenses are grouped by
   supplier (a Paid money-out invoice's supplier, with the RPM
   utility rows folded into Real Property Management, the same
   rule as the paid totals). Only fully Paid invoices count, so
   a partially paid sent invoice contributes nothing here — the
   Overview figures (from the API) are the place that handles
   partial payments. Income rows come first (biggest first),
   then expense rows (biggest first). Returns { rows, income,
   expenses, profit } — the totals for the footer. */
export function incomeExpenseByCategory(invoices, fy) {
  const incomeBy = {};
  const expenseBy = {};
  (invoices || []).forEach((inv) => {
    if (inv.status !== 'Paid') return;
    if (fy && fy !== 'all' && inv.fiscal_year !== fy) return;
    const amount = Number(inv.amount_npr) || 0;
    if (inv.kind === 'sent') {
      const name = inv.client_name || 'Unknown';
      incomeBy[name] = Math.round(((incomeBy[name] || 0) + amount) * 100) / 100;
    } else if (isMoneyOut(inv)) {
      let name = inv.client_name || 'Unknown';
      if (inv.kind === 'paid_utility' && name === RPM_UTILITY_LABEL) name = RPM_NAME;
      expenseBy[name] = Math.round(((expenseBy[name] || 0) + amount) * 100) / 100;
    }
  });
  const rows = [
    ...Object.entries(incomeBy)
      .map(([category, income]) => ({ category, income, expense: 0 }))
      .sort((a, b) => b.income - a.income),
    ...Object.entries(expenseBy)
      .map(([category, expense]) => ({ category, income: 0, expense }))
      .sort((a, b) => b.expense - a.expense),
  ];
  const income = Math.round(rows.reduce((s, r) => s + r.income, 0) * 100) / 100;
  const expenses = Math.round(rows.reduce((s, r) => s + r.expense, 0) * 100) / 100;
  return { rows, income, expenses, profit: Math.round((income - expenses) * 100) / 100 };
}

/* The vendor bills that are paid (kind=received, status Paid),
   grouped by supplier — the counterpart to the open bills list.
   The Suppliers paid totals below count paid money-out invoices,
   which never include a paid received bill, so a bill that is paid
   would otherwise vanish from this tab entirely. Groups sort by
   total paid, biggest first; bills inside a group newest first. */
export function groupPaidBills(invoices, fy) {
  const groups = {};
  (invoices || []).forEach((inv) => {
    if (inv.kind !== 'received' || inv.status !== 'Paid') return;
    if (fy && fy !== 'all' && inv.fiscal_year !== fy) return;
    const name = inv.client_name || 'Unknown';
    if (!groups[name]) groups[name] = { name, total: 0, bills: [] };
    groups[name].total = Math.round((groups[name].total + (Number(inv.amount_npr) || 0)) * 100) / 100;
    groups[name].bills.push(inv);
  });
  return Object.values(groups)
    .map((g) => ({ ...g, bills: g.bills.sort((a, b) => String(b.date_ad || '').localeCompare(String(a.date_ad || ''))) }))
    .sort((a, b) => b.total - a.total);
}

/* One supplier's paid bills, with its own sort state — the table
   sorts only the bills actually shown, after the fiscal-year
   filter. It starts newest first, as before. */
function PaidGroup({ group }) {
  const { t, money } = useLocale();
  const sort = useTableSort('paid', 'desc');
  const sorted = sort.apply(group.bills, (b, key) => {
    switch (key) {
      case 'service': return b.service || '';
      case 'amount': return b.amount_npr;
      case 'paid': return b.paid_date_ad || b.paid_date_bs || '';
      default: return b.invoice_number || '';
    }
  });
  return (
    <div>
      <h5 className="h6 mt-3">{group.name} — {money(group.total)}</h5>
      <div className="table-responsive">
        <table className="table table-striped table-sm bg-white">
          <thead>
            <tr>
              <SortHeader label={t('Invoice no.')} sortKey="number" activeKey={sort.sortKey} dir={sort.sortDir} onSort={sort.onSort} />
              <SortHeader label={t('Service')} sortKey="service" activeKey={sort.sortKey} dir={sort.sortDir} onSort={sort.onSort} />
              <SortHeader label={t('Amount')} sortKey="amount" activeKey={sort.sortKey} dir={sort.sortDir} onSort={sort.onSort} className="text-right" />
              <SortHeader label={t('Payment date')} sortKey="paid" activeKey={sort.sortKey} dir={sort.sortDir} onSort={sort.onSort} />
            </tr>
          </thead>
          <tbody>
            {sorted.map((b) => (
              <tr key={b.id}>
                <td>{b.invoice_number || '—'}</td>
                <td>{b.service}</td>
                <td className="text-right">{money(b.amount_npr)}</td>
                <td>{b.paid_date_ad || b.paid_date_bs ? dateLabel(b.paid_date_ad, b.paid_date_bs) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function VendorBills({ api, refreshKey, fy, initialInvoices }) {
  const { t, money, digits } = useLocale();
  const effectiveFy = fy || 'all';
  const [invoices, setInvoices] = useState(initialInvoices || null);
  const [loading, setLoading] = useState(!initialInvoices);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (initialInvoices) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        let rows = [];
        let page = 1;
        let total = Infinity;
        while (rows.length < total) {
          const resp = await api('/invoices?per_page=200&page=' + page);
          const d = (resp && resp.data) || [];
          total = (resp && resp.meta && resp.meta.pagination && resp.meta.pagination.total) || d.length;
          rows = rows.concat(d);
          page += 1;
          if (!d.length) break;
        }
        if (cancelled) return;
        setInvoices(rows);
      } catch (err) {
        if (!cancelled) setLoadError(friendlyError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // Re-fetch when a Billing write lands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  /* One sort state per table. The open bills start newest first
     and the suppliers totals start biggest first, as before;
     each table sorts only the rows actually shown, after the
     fiscal-year filter. */
  const openSort = useTableSort('issued', 'desc');
  const totalsSort = useTableSort('total', 'desc');
  /* The income and expenses table pages 10 rows at a time; the
     page resets to the first page whenever the fiscal year
     changes, so a page that no longer exists is never shown. */
  const [reportPage, setReportPage] = useState(1);
  useEffect(() => { setReportPage(1); }, [effectiveFy]);

  const inFy = (inv) => effectiveFy === 'all' || inv.fiscal_year === effectiveFy;
  const openBills = openSort.apply(
    (invoices || []).filter((b) => b.kind === 'received' && b.status !== 'Paid' && inFy(b)),
    (b, key) => {
      switch (key) {
        case 'supplier': return b.client_name || '';
        case 'service': return b.service || '';
        case 'amount': return b.amount_npr;
        case 'status': return b.status || '';
        case 'issued': return b.date_ad || '';
        default: return b.invoice_number || '';
      }
    });
  const owed = openBills.reduce((sum, b) => sum + (Number(b.remaining_amount_npr) || 0), 0);
  const paidRows = totalsSort.apply(paidSupplierTotals(invoices, effectiveFy), (s, key) => {
    switch (key) {
      case 'payments': return s.count;
      case 'total': return s.total;
      default: return s.name || '';
    }
  });
  const paidGroups = groupPaidBills(invoices, effectiveFy);
  const report = incomeExpenseByCategory(invoices, effectiveFy);
  const REPORT_PAGE_SIZE = 10;
  const reportPages = Math.max(1, Math.ceil(report.rows.length / REPORT_PAGE_SIZE));
  const safeReportPage = Math.min(reportPage, reportPages);
  const reportRows = report.rows.slice((safeReportPage - 1) * REPORT_PAGE_SIZE, safeReportPage * REPORT_PAGE_SIZE);

  return (
    <>
      <h3 className="h5">{t('Vendor Bills')}</h3>
      <p className="mb-2 text-muted">{t('What suppliers have been paid, and what is still owed to them.')}</p>
      <p className="mb-2 text-muted small">{t('Showing {fy}.', { fy: effectiveFy === 'all' ? t('all years') : digits(effectiveFy) })}</p>
      {loading && <p className="text-muted">{t('Loading vendor bills…')}</p>}
      {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
      {invoices && (
        <>
          <h4 className="h6 mt-3">{t('Income and expenses')}</h4>
          {report.rows.length === 0 ? (
            <p className="text-muted">{effectiveFy === 'all' ? t('No income or expenses in any year.') : t('No income or expenses in {fy}.', { fy: digits(effectiveFy) })}</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-striped table-sm bg-white">
                  <thead>
                    <tr>
                      <th>{t('Category')}</th>
                      <th className="text-right">{t('Income')}</th>
                      <th className="text-right">{t('Expenses')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportRows.map((r) => (
                      <tr key={r.category}>
                        <td>{r.category}</td>
                        <td className="text-right">{r.income ? money(r.income) : '—'}</td>
                        <td className="text-right">{r.expense ? money(r.expense) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>{t('Total')}</th>
                      <th className="text-right">{money(report.income)}</th>
                      <th className="text-right">{money(report.expenses)}</th>
                    </tr>
                    <tr>
                      <th>{t('Profit')}</th>
                      <th className="text-right" colSpan={2}>{money(report.profit)}</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {reportPages > 1 && (
                <nav aria-label={t('Page')}>
                  <ul className="pagination pagination-sm">
                    <li className={'page-item' + (safeReportPage <= 1 ? ' disabled' : '')}>
                      <button type="button" className="page-link" disabled={safeReportPage <= 1} onClick={() => setReportPage(safeReportPage - 1)}>{t('Previous')}</button>
                    </li>
                    {Array.from({ length: reportPages }, (_, i) => i + 1).map((p) => (
                      <li key={p} className={'page-item' + (p === safeReportPage ? ' active' : '')}>
                        <button type="button" className="page-link" onClick={() => setReportPage(p)}>{digits(p)}</button>
                      </li>
                    ))}
                    <li className={'page-item' + (safeReportPage >= reportPages ? ' disabled' : '')}>
                      <button type="button" className="page-link" disabled={safeReportPage >= reportPages} onClick={() => setReportPage(safeReportPage + 1)}>{t('Next')}</button>
                    </li>
                  </ul>
                  <p className="text-muted small">{t('Page {page} of {pages}', { page: digits(safeReportPage), pages: digits(reportPages) })}</p>
                </nav>
              )}
            </>
          )}
          <h4 className="h6 mt-3">{t('Open vendor bills')}</h4>
          {openBills.length === 0 ? (
            <p className="text-muted">{t('No open vendor bills.')}</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-sm bg-white">
                <thead>
                  <tr>
                    <SortHeader label={t('Invoice no.')} sortKey="number" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} />
                    <SortHeader label={t('Supplier')} sortKey="supplier" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} />
                    <SortHeader label={t('Service')} sortKey="service" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} />
                    <SortHeader label={t('Amount')} sortKey="amount" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} className="text-right" />
                    <SortHeader label={t('Status')} sortKey="status" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} />
                    <SortHeader label={t('Issued')} sortKey="issued" activeKey={openSort.sortKey} dir={openSort.sortDir} onSort={openSort.onSort} />
                  </tr>
                </thead>
                <tbody>
                  {openBills.map((b) => (
                    <tr key={b.id}>
                      <td>{b.invoice_number || '—'}</td>
                      <td>{b.client_name}</td>
                      <td>{b.service}</td>
                      <td className="text-right">{money(b.amount_npr)}</td>
                      <td><span className={'badge ' + statusBadge(b.status)}>{t(b.status)}</span></td>
                      <td>{dateLabel(b.date_ad, b.date_bs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <h4 className="h6 mt-3">{t('Paid vendor bills')}</h4>
          {paidGroups.length === 0 ? (
            <p className="text-muted">{effectiveFy === 'all' ? t('No paid vendor bills.') : t('No paid vendor bills in {fy}.', { fy: digits(effectiveFy) })}</p>
          ) : (
            paidGroups.map((g) => (
              <PaidGroup key={g.name} group={g} />
            ))
          )}
          <h4 className="h6 mt-3">{t('Owed to vendors')}</h4>
          <p className="text-muted">{money(owed)}</p>
          <h4 className="h6 mt-3">{t('Suppliers — paid totals')}</h4>
          {paidRows.length === 0 ? (
            <p className="text-muted">{effectiveFy === 'all' ? t('No paid vendor bills in any year.') : t('No paid vendor bills in {fy}.', { fy: digits(effectiveFy) })}</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-sm bg-white">
                <thead>
                  <tr>
                    <SortHeader label={t('Supplier')} sortKey="supplier" activeKey={totalsSort.sortKey} dir={totalsSort.sortDir} onSort={totalsSort.onSort} />
                    <SortHeader label={t('Payments')} sortKey="payments" activeKey={totalsSort.sortKey} dir={totalsSort.sortDir} onSort={totalsSort.onSort} className="text-right" />
                    <SortHeader label={t('Total paid')} sortKey="total" activeKey={totalsSort.sortKey} dir={totalsSort.sortDir} onSort={totalsSort.onSort} className="text-right" />
                  </tr>
                </thead>
                <tbody>
                  {paidRows.map((s, i) => (
                    <tr key={i}>
                      <td>{s.name}</td>
                      <td className="text-right">{digits(s.count)}</td>
                      <td className="text-right">{money(s.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
