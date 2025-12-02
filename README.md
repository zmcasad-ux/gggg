# Zubair Medicine — Offline Billing System

Professional, offline-ready billing app built with HTML, CSS and vanilla JavaScript.
This repo contains a single-page web app you can run locally or host on GitHub Pages.

## Files
- `index.html` — main app
- `style.css` — styling
- `app.js` — application logic
- `products.json` — sample products (optional load)
- `README.md` — this file
- `LICENSE` — MIT

## How to use
1. Download the repository and open `index.html` in your browser.
2. Click **Load Sample Data** to populate products (or use Add Product).
3. Add items to cart, set discount/tax, then Save/Print/Export invoice.
4. Data is stored in `localStorage` under keys `zmed_products_v2` and `zmed_invoices_v2`.

## Notes
- On some browsers, `fetch('products.json')` may be blocked when opening `index.html` via `file://`. Use the **Load Sample Data** button or host via a simple local server:
  ```bash
  python3 -m http.server 8000
  # then open http://localhost:8000
  ```

## License
MIT