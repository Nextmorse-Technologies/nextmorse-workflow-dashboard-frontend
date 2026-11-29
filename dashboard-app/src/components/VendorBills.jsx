import { useEffect, useState } from 'react';
import { friendlyError } from '../api.js';
import { useLocale } from '../i18n.js';
import { dateLabel, parseBs, BS_MONTHS } from '../dates.js';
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

/* The month an invoice belongs to, from its paid date (the issue
   date when no paid date is on record) — the same date the report
   tables group by. BS months first (the fiscal year is BS-based);
   an invoice with no BS date at all falls under its AD month.
   Returns { key, sortKey, bsLabel, ad } or null when the invoice
   has no date at all. */
export function invoiceMonth(inv) {
  const bs = inv.paid_date_bs || inv.date_bs;
  const ad = inv.paid_date_ad || inv.date_ad;
  const p = parseBs(bs);
  if (p) {
    return {
      key: p.y + '-' + String(p.mo).padStart(2, '0'),
      sortKey: p.y * 100 + p.mo,
      bsLabel: BS_MONTHS[p.mo - 1] + ' ' + p.y,
      bsYear: p.y,
      bsMonth: p.mo,
      ad: ad || '',
    };
  }
  if (ad) {
    const m = /^(\d{4})-(\d{2})/.exec(ad);
    if (!m) return null;
    return {
      key: 'AD-' + m[1] + '-' + m[2],
      sortKey: (+m[1] + 57) * 100 + +m[2],
      bsLabel: '',
      ad,
    };
  }
  return null;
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
export function incomeExpenseByCategory(invoices, fy, month) {
  const incomeBy = {};
  const expenseBy = {};
  (invoices || []).forEach((inv) => {
    if (inv.status !== 'Paid') return;
    if (fy && fy !== 'all' && inv.fiscal_year !== fy) return;
    if (month && month !== 'all') {
      const m = invoiceMonth(inv);
      if (!m || m.key !== month) return;
    }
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

/* Income and expenses by month for one fiscal year — one row per
   month, newest first, with the date in both Nepali and English:
   the BS month and year first, then the AD month or months that
   month spans in brackets, the same BS-first convention as the
   rest of the dashboard. Cash basis, same as the category table:
   income is a Paid sent invoice on its paid date, expenses are
   Paid money-out invoices on their paid date; where a Paid
   invoice has no paid date on record the issue date is used
   instead. Only fully Paid invoices count, so a partially paid
   sent invoice contributes nothing here — the Overview figures
   (from the API) are the place that handles partial payments.
   Months are BS months (the fiscal year is BS-based); an invoice
   with no BS date at all falls under its AD month instead.
   Returns { rows, income, expenses, profit } — the totals for
   the footer. */
export function monthlyIncomeExpenses(invoices, fy, month) {
  const byMonth = {};
  const adMonthLabel = (ad) => {
    if (!ad) return '';
    const d = new Date(ad + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  };
  (invoices || []).forEach((inv) => {
    if (inv.status !== 'Paid') return;
    if (fy && fy !== 'all' && inv.fiscal_year !== fy) return;
    const m = invoiceMonth(inv);
    if (!m) return;
    if (month && month !== 'all' && m.key !== month) return;
    const amount = Number(inv.amount_npr) || 0;
    const row = byMonth[m.key] || { key: m.key, sortKey: m.sortKey, bsLabel: m.bsLabel, bsYear: m.bsYear, bsMonth: m.bsMonth, income: 0, expenses: 0, ad: m.ad };
    if (inv.kind === 'sent') {
      row.income = Math.round((row.income + amount) * 100) / 100;
    } else if (isMoneyOut(inv)) {
      row.expenses = Math.round((row.expenses + amount) * 100) / 100;
    } else {
      return;
    }
    byMonth[m.key] = row;
  });
  const rows = Object.values(byMonth)
    .map((r) => {
      /* The AD months a BS month spans, from the BS month itself:
         Mangsir 2083 -> "Nov–Dec 2026". A BS month always starts
         mid-way through one AD month and ends mid-way through the
         next, so it spans exactly two AD months. Computed from the
         BS month, not from the invoices' AD dates — one invoice
         (GeoNext No. 006, id 300) has an AD date that disagrees
         with its BS date, and it would stretch the range. */
      let adLabel = '';
      if (r.bsYear && r.bsMonth) {
        const AD_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const startMo = ((r.bsMonth + 2) % 12) + 1;
        const startY = r.bsYear - 57 + (r.bsMonth >= 10 ? 1 : 0);
        const endMo = (startMo % 12) + 1;
        const endY = startY + (startMo === 12 ? 1 : 0);
        adLabel = startY === endY
          ? AD_SHORT[startMo - 1] + '–' + AD_SHORT[endMo - 1] + ' ' + startY
          : AD_SHORT[startMo - 1] + ' ' + startY + '–' + AD_SHORT[endMo - 1] + ' ' + endY;
      } else {
        adLabel = adMonthLabel(r.ad);
      }
      return {
        ...r,
        date: r.bsLabel ? (adLabel ? r.bsLabel + ' (' + adLabel + ')' : r.bsLabel) : adLabel,
        net: Math.round((r.income - r.expenses) * 100) / 100,
      };
    })
    .sort((a, b) => b.sortKey - a.sortKey);
  const income = Math.round(rows.reduce((s, r) => s + r.income, 0) * 100) / 100;
  const expenses = Math.round(rows.reduce((s, r) => s + r.expenses, 0) * 100) / 100;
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
  const [monthlyPage, setMonthlyPage] = useState(1);
  /* The month selector, like the fiscal-year picker: 'all' is every
     month in the picked fiscal year, otherwise one BS month. It
     resets when the fiscal year changes, and both report tables
     go back to page one whenever it or the fiscal year changes. */
  const [selectedMonth, setSelectedMonth] = useState('all');
  useEffect(() => { setSelectedMonth('all'); }, [effectiveFy]);
  useEffect(() => { setReportPage(1); setMonthlyPage(1); }, [effectiveFy, selectedMonth]);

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
  /* The months in the picked fiscal year, newest first — the
     options for the month selector. The two report tables below
     are then filtered to the picked month, like the fiscal-year
     picker filters them to the picked year. */
  const monthlyAll = monthlyIncomeExpenses(invoices, effectiveFy);
  const selectedMonthLabel = (monthlyAll.rows.find((r) => r.key === selectedMonth) || {}).date || '';
  const report = incomeExpenseByCategory(invoices, effectiveFy, selectedMonth);
  const REPORT_PAGE_SIZE = 10;
  const reportPages = Math.max(1, Math.ceil(report.rows.length / REPORT_PAGE_SIZE));
  const safeReportPage = Math.min(reportPage, reportPages);
  const monthly = monthlyIncomeExpenses(invoices, effectiveFy, selectedMonth);
  const MONTHLY_PAGE_SIZE = 10;
  const monthlyPages = Math.max(1, Math.ceil(monthly.rows.length / MONTHLY_PAGE_SIZE));
  const safeMonthlyPage = Math.min(monthlyPage, monthlyPages);
  const monthlyRows = monthly.rows.slice((safeMonthlyPage - 1) * MONTHLY_PAGE_SIZE, safeMonthlyPage * MONTHLY_PAGE_SIZE);
  const reportRows = report.rows.slice((safeReportPage - 1) * REPORT_PAGE_SIZE, safeReportPage * REPORT_PAGE_SIZE);

  return (
    <>
      <h3 className="h5">{t('Vendor Bills')}</h3>
      <p className="mb-2 text-muted">{t('What suppliers have been paid, and what is still owed to them.')}</p>
      <p className="mb-2 text-muted small">{selectedMonth === 'all' ? t('Showing {fy}.', { fy: effectiveFy === 'all' ? t('all years') : digits(effectiveFy) }) : t('Showing {fy} — {month}.', { fy: effectiveFy === 'all' ? t('all years') : digits(effectiveFy), month: selectedMonthLabel })}</p>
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
          <div className="d-flex justify-content-between align-items-center mt-3 mb-2">
            <h4 className="h6 mb-0">{t('Income and expenses by month')}</h4>
            <select className="form-select form-select-sm w-auto" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} aria-label={t('Month')}>
              <option value="all">{t('All months')}</option>
              {monthlyAll.rows.map((r) => (
                <option key={r.key} value={r.key}>{r.date}</option>
              ))}
            </select>
          </div>
          {monthly.rows.length === 0 ? (
            <p className="text-muted">{effectiveFy === 'all' ? t('No income or expenses in any year.') : t('No income or expenses in {fy}.', { fy: digits(effectiveFy) })}</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-striped table-sm bg-white">
                  <thead>
                    <tr>
                      <th>{t('Date')}</th>
                      <th className="text-right">{t('Income')}</th>
                      <th className="text-right">{t('Expenses')}</th>
                      <th className="text-right">{t('Net')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.map((r) => (
                      <tr key={r.key}>
                        <td>{r.date}</td>
                        <td className="text-right">{r.income ? money(r.income) : '—'}</td>
                        <td className="text-right">{r.expenses ? money(r.expenses) : '—'}</td>
                        <td className="text-right">{money(r.net)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>{t('Total')}</th>
                      <th className="text-right">{money(monthly.income)}</th>
                      <th className="text-right">{money(monthly.expenses)}</th>
                      <th className="text-right">{money(monthly.profit)}</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {monthlyPages > 1 && (
                <nav aria-label={t('Page')}>
                  <ul className="pagination pagination-sm">
                    <li className={'page-item' + (safeMonthlyPage <= 1 ? ' disabled' : '')}>
                      <button type="button" className="page-link" disabled={safeMonthlyPage <= 1} onClick={() => setMonthlyPage(safeMonthlyPage - 1)}>{t('Previous')}</button>
                    </li>
                    {Array.from({ length: monthlyPages }, (_, i) => i + 1).map((p) => (
                      <li key={p} className={'page-item' + (p === safeMonthlyPage ? ' active' : '')}>
                        <button type="button" className="page-link" onClick={() => setMonthlyPage(p)}>{digits(p)}</button>
                      </li>
                    ))}
                    <li className={'page-item' + (safeMonthlyPage >= monthlyPages ? ' disabled' : '')}>
                      <button type="button" className="page-link" disabled={safeMonthlyPage >= monthlyPages} onClick={() => setMonthlyPage(safeMonthlyPage + 1)}>{t('Next')}</button>
                    </li>
                  </ul>
                  <p className="text-muted small">{t('Page {page} of {pages}', { page: digits(safeMonthlyPage), pages: digits(monthlyPages) })}</p>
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
