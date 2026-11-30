import websiteData from '../websiteData.json';

/* ContactInfo — the contact block on the nextmorse.com homepage
 * (the right column of the contact section), rendered from
 * website.sqlite (the website's own database, separate from the
 * dashboard's database.sql). The data comes through
 * websiteData.json, generated from data/website.sqlite by
 * data/build-website-data.py — the React homepage reads its data
 * from website.sqlite, not from the dashboard's data.
 *
 * Shows BOTH offices, from the database:
 *  - Headquarters (latest address): Shanti Niketan Marg,
 *    Gairidhara, Kathmandu — phone + email, with the "Get
 *    directions on the map" link.
 *  - Canada office (Winnipeg branch): 71 Braswell Bay, Winnipeg,
 *    Manitoba R3X 2B6, Canada — phone.
 *    (Bijaya, 30 Nov 2026 — FINAL: the Canada phone
 *    +1 431 688-7717 STAYS in the contact block, as it was. The
 *    WhatsApp number +977 984-3714666 is used everywhere ELSE —
 *    site, meta, JSON-LD telephone — but the contact block shows
 *    both offices' phones. This restores the Canada phone after
 *    Bijaya's "WhatsApp everywhere, including contact" was
 *    corrected — the Canada phone stays.)
 * The old Kamal Marg, Kamalpokhari address is NOT used (it was the
 * old office). The logo image is generated from the media BLOBs.
 * The contact form (FormKeep) stays static HTML — only the
 * contact info is rendered from the database.
 *
 * Renders the same markup the static block used (logo, address
 * with a line break after the street, phone, email, directions
 * link), plus the Canada office below it, so the homepage keeps
 * its look — only the source of the data changed, from hardcoded
 * HTML to the website's own database. */
export default function ContactInfo() {
  const s = websiteData.siteSettings || {};
  const hqAddress = s.address || '';
  const canadaAddress = s.address_canada || '';
  const hqPhone = s.phone_primary || '';
  const canadaPhone = s.phone_canada || '';
  const email = s.email_contact || s.email || '';

  /* "Shanti Niketan Marg, Gairidhara, Kathmandu" renders as
   * "Shanti Niketan Marg,<br>Gairidhara, Kathmandu" — break after
   * the street, as the static block did. */
  const splitAddress = (addr) => {
    const i = addr.indexOf(', ');
    if (i === -1) return [addr, ''];
    return [addr.slice(0, i + 1), addr.slice(i + 2)];
  };
  const [hqStreet, hqRest] = splitAddress(hqAddress);
  const [caStreet, caRest] = splitAddress(canadaAddress);

  return (
    <>
      <a href="index.html"><img className="img-fluid mb-4 mb-lg-5" src="images/logo.svg" alt="logo" style={{ maxWidth: '70%' }} /></a>
      <p className="mb-4">{hqStreet}<br />{hqRest}</p>
      <h4 className="mb-4 font-weight-bold"><a href="#">{hqPhone}</a></h4>
      <a className="text-dark" href="#">{email}</a>
      <a href="https://maps.app.goo.gl/2zFU4Pwz4Lhd57189" target="_blank" rel="noreferrer" className="p-3 bg-light mt-4 mt-lg-5 d-block border-radius">
        <span className="text-dark"><i className="fas fa-map pr-1 text-dark"></i>Get directions on the map</span>
      </a>
      <hr className="my-4" />
      <h6 className="mb-2 font-weight-bold">Canada Office</h6>
      <p className="mb-2">{caStreet}<br />{caRest}</p>
      <h6 className="mb-0 font-weight-bold"><a href="#">{canadaPhone}</a></h6>
    </>
  );
}
