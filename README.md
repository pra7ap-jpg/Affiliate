# FridayDeals

Handpicked Amazon India affiliate deals site (fridaydeals.online).
Static frontend plus Netlify Functions. Products live in a Google Sheet and
are served as CSV through `/api/deals`.

## Structure

- `public/` - the public site (`index.html`, `style.css`, `script.js`) plus `_redirects` and `_headers`
- `public/fnsoano.html` - admin page (no secrets in the page; login is checked server-side)
- `netlify/functions/` - API handlers (`deals`, `deal`, `admin-add`, retired `add-deal`)
- `netlify.toml` - redirects and security headers
- Share pages live at `/deal/<ASIN>` with Open Graph tags

## Deploy

Netlify publish directory is `public`, functions are in `netlify/functions`,
no build command. Deploys run through the Netlify API digest flow (a plain
zip deploy does not register functions); Git-linked builds work from the
same layout once the Netlify GitHub app can access this repository.

## Environment variables (set in the Netlify dashboard, never in code)

- `ADMIN_PASSWORD` - admin login password
- `SCRAPER_API_KEY` - ScraperAPI key used by the admin add flow
- `SHEET_WEBHOOK_URL` - Google Apps Script webhook that appends products to the Sheet
- `SHEET_WEBHOOK_TOKEN` - optional shared token forwarded to the webhook

The public site needs no environment variables; only the admin add flow does.

## Notes

- Affiliate tag: `affindi-21` on every Amazon link.
- Prices are checked before a product is listed; the price on Amazon at
  checkout is always final.
- As an Amazon Associate, FridayDeals earns from qualifying purchases.
