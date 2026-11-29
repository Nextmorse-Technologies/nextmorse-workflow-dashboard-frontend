import websiteData from '../websiteData.json';

/* Services grid — the 9 services on the nextmorse.com homepage,
 * rendered from website.sqlite (the website's own database, separate
 * from the dashboard's database.sql). The data comes through
 * websiteData.json, generated from data/website.sqlite by
 * data/build-website-data.py — the React homepage reads its data
 * from website.sqlite, not from the dashboard's data.
 *
 * Renders the same markup the static grid used (category-item with
 * its flaticon icon + category-title link), in the same order, so
 * the homepage looks identical — only the source of the data
 * changed, from hardcoded HTML to the website's own database. */
export default function Services() {
  const services = websiteData.services || [];
  return (
    <div className="category category-grid-style-01 justify-content-center">
      {services.map((s) => (
        <div className="category-item" key={s.id}>
          <div className="category-icon">
            <i className={s.icon || ''}></i>
          </div>
          <a href="#" className="category-title">{s.name}</a>
        </div>
      ))}
      <div className="clearfix"></div>
    </div>
  );
}
