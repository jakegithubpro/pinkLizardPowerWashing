# Pink Lizard Power Washing

Website for [pinklizard-powerwashing.com](https://pinklizard-powerwashing.com). Plain HTML, CSS and JavaScript served by GitHub Pages from `main`: no build step. `CNAME` keeps the custom domain connected, so don't delete it.

Preview locally: `python3 -m http.server 8765`, then open http://localhost:8765.

| What | Where |
| --- | --- |
| Page text | `index.html` |
| Phone, email, form key, Google IDs, team photos, service list | `js/config.js` (the phone and email also appear as links in `index.html`) |
| Google reviews, rating and count | `data/reviews.js` |
| Before-and-after projects | `data/projects.js` |
| Privacy policy | `privacy.html` |
| Styles | `css/site.css` |
| Behavior: tracking, slider, carousel, estimate form | `js/site.js` |
| Opening animation, mascot | `js/hero.js`, `js/mascot.js` |

## Add a review
Add an entry to `REVIEWS`. **First names only**: this repository is public, so never put a last name, username, address or review screenshot in it. Copy the text exactly. When the Google totals change, update `rating` and `count` too (and the fallback numbers in the hero of `index.html`).

## Add a project
1. Crop both photos to 4:3 and export each as WebP at 320, 800 and 1430 px wide.
2. Save them in `images/projects/` as `<id>-before-800.webp`, `<id>-after-800.webp` and so on. Remove location data from the files.
3. Add an entry to `PROJECTS`. Its category filter appears automatically. For window cleaning use `service: 'window'`; add `single: true` to show one photo without a slider (only the `after` images are needed).

Keep originals in `private-assets/`, which Git ignores.

## Team and owner photos
Set `teamPhoto` and `ownerPhoto` in `js/config.js`. The About section switches to a photo layout.

## Extra trust points
Once confirmed as accurate, copy one `<li>` in the `benefits` list in `index.html` for claims such as insurance, a guarantee, homes cleaned, years of experience or certifications.

## Estimate form
Requests are emailed through [Web3Forms](https://web3forms.com) to the inbox the access key was created for. The key is meant to be public. The success screen appears only after Web3Forms accepts the request. Photo uploads need a paid Web3Forms plan, so the form invites people to text photos instead.

## Google Ads and Analytics
Nothing loads from Google until IDs are set in `js/config.js`:
- `ga4Id`: GA4 Measurement ID (`G-...`)
- `googleAdsId`: Google Ads ID (`AW-...`)
- `adsConversions`: the conversion label for `estimate_submitted`, and optionally `phone_clicked`

Events: `estimate_opened`, `service_selected`, `estimate_step_2`, `estimate_submitted`, `phone_clicked`, `text_clicked`, `reviews_clicked`, `portfolio_interaction`. Without IDs they only go to `window.dataLayer`. Never pass customer details to `track()`. UTM tags and Google click IDs are kept for the visit and added to the estimate email as "Ad source".
