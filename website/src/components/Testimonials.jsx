import websiteData from '../websiteData.json';

/* Testimonials — the real client testimonials on the nextmorse.com
 * homepage, rendered from website.sqlite (the website's own
 * database, separate from the dashboard's database.sql). The data
 * comes through websiteData.json, generated from data/website.sqlite
 * by data/build-website-data.py — the React homepage reads its data
 * from website.sqlite, not from the dashboard's data.
 *
 * Renders the same markup the static carousel used (an .item per
 * testimonial: avatar, quote, author name + company), in the same
 * order, so the homepage looks identical — only the source of the
 * data changed, from hardcoded HTML to the website's own database.
 * The avatar image path points at the file generated from the
 * media BLOBs (the avatar is stored as a BLOB in the database).
 *
 * This mounts ON the .owl-carousel container itself (the container
 * carries id="testimonials"), so the .item divs are direct children
 * of the carousel — Owl Carousel reads them as its items. The
 * mount uses flushSync (in pricing.jsx) so the items are in the DOM
 * before Owl Carousel initialises on document ready. */
export default function Testimonials() {
  const testimonials = websiteData.testimonials || [];
  return (
    <>
      {testimonials.map((tm) => (
        <div className="item" key={tm.id}>
          <div className="testimonial-item">
            <div className="testimonial-avatar shadow">
              <img className="img-fluid rounded-circle" src={tm.photoPath} alt="" />
            </div>
            <div className="testimonial-content">
              <p>{tm.quote}</p>
            </div>
            <div className="testimonial-author">
              <div className="testimonial-name">
                <h6 className="mb-1">{tm.authorName}</h6>
                <span>{tm.company}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
