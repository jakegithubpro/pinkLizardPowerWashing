# Pink Lizard Power Washing

Website for [pinklizard-powerwashing.com](https://pinklizard-powerwashing.com) — professional pressure washing in Southborough, Northborough, Hopkinton & Framingham, MA.

A single static page (`index.html`) served by GitHub Pages. The `CNAME` file keeps the custom domain connected — don't delete it.

## Editing
Business details live in the `CONFIG` block at the top of the script in `index.html`:
- `phone`, `email`, `serviceArea`
- `web3formsKey` — the Web3Forms Access Key that emails estimate requests to you (see below)
- `heroPhotos` — optional `{ dirty, clean }` image paths to use real photos in the hero animation

## Images
- `images/patio-before.jpg`, `images/patio-after.jpg` — before/after slider
- `images/lizard-*.png` — logo and the animated mascot (body and tail are separate so the tail can wiggle)

## Estimate form (email delivery)
The estimate form emails each request to the business inbox through [Web3Forms](https://web3forms.com)
(free: 250 submissions a month, no server needed). The customer only clicks the button; nothing opens
on their device.

One-time setup:
1. Go to https://web3forms.com, enter `pinklizardforms@gmail.com` (the estimates-only inbox) and click **Create Access Key**.
2. Open the email Web3Forms sends and copy the Access Key (looks like `a1b2c3d4-....`).
3. In `index.html`, find `web3formsKey: 'YOUR_WEB3FORMS_ACCESS_KEY'` and paste the key between the quotes.
4. Commit and push. Submit a test request on the live site and check the inbox (and the spam folder the first time;
   mark it "Not spam").

The Access Key is meant to be public: it can only send to the inbox it was made for, so it is safe in the page.
Spam protection: a hidden honeypot field plus Web3Forms' own filtering. Until a key is set, the form shows
"please call us" instead of pretending to send.
