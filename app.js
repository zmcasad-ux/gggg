
/* Zubair Medicine — app.js
   Required files: products.json (optional)
   Offline, localStorage-based billing app.
*/
(() => {
  const qs = s => document.querySelector(s);
  const qsa = s => document.querySelectorAll(s);
  const productsKey = 'zmed_products_v2';
  const invoicesKey = 'zmed_invoices_v2';

  // UI elements
  const productsList = qs('#products-list');
  const productTpl = qs('#product-row-tpl');
  const searchInput = qs('#search');
  const categorySel = qs('#category');
  const cartBody = qs('#cart-body');
  const subtotalEl = qs('#subtotal');
  const discountEl = qs('#discount');
  const taxEl = qs('#tax');
  const totalEl = qs('#total');
  const invoiceDateEl = qs('#invoice-date');

  const btnLoadSample = qs('#btn-load-sample');
  const btnAddProduct = qs('#btn-add-product');
  const btnSaveProducts = qs('#btn-save-products');
  const btnSaveInvoice = qs('#btn-save-invoice');
  const btnExportJSON = qs('#btn-export-json');
  const btnExportCSV = qs('#btn-export-csv');
  const btnPrint = qs('#btn-print');
  const btnClear = qs('#btn-clear');
  const btnLoadInvoices = qs('#btn-load-invoices');

  // state
  let products = [];
  let cart = [];

  // init
  invoiceDateEl.textContent = new Date().toLocaleString();

  function loadProducts() {
    const raw = localStorage.getItem(productsKey);
    if (raw) {
      try { products = JSON.parse(raw); return; } catch(e){ products = []; }
    }
    // try loading products.json (fetch will fail on file:// in some browsers; user can click Load Sample)
    products = [];
  }

  function saveProducts() {
    localStorage.setItem(productsKey, JSON.stringify(products, null, 2));
  }

  function renderCategories() {
    const cats = Array.from(new Set(products.map(p => p.category || 'Uncategorized')));
    categorySel.innerHTML = '<option value="">All</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
  }

  function renderProducts(filter='') {
    productsList.innerHTML = '';
    const q = filter.trim().toLowerCase();
    const category = categorySel.value;
    const shown = products.filter(p => {
      if (category && p.category !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || (p.code||'').toLowerCase().includes(q);
    });
    shown.forEach(p => {
      const node = productTpl.content.cloneNode(true);
      node.querySelector('.name').textContent = p.name;
      node.querySelector('.meta').textContent = `${p.code || ''} • Rs ${Number(p.price).toFixed(2)} • stock ${p.stock||0}`;
      const qty = node.querySelector('.qty');
      const addBtn = node.querySelector('.add');
      addBtn.addEventListener('click', () => addToCart(p.code, Number(qty.value)||1));
      productsList.appendChild(node);
    });
  }

  function addToCart(code, qty=1) {
    const prod = products.find(p => p.code === code);
    if (!prod) return alert('Product not found');
    const existing = cart.find(c => c.code === code);
    if (existing) existing.qty += qty; else cart.push({ code: prod.code, name: prod.name, price: prod.price, qty });
    renderCart();
  }

  function renderCart() {
    cartBody.innerHTML = '';
    let subtotal = 0;
    cart.forEach((c, idx) => {
      const tr = document.createElement('tr');
      const amount = c.price * c.qty; subtotal += amount;
      tr.innerHTML = `<td>${c.name}<div class="muted">${c.code}</div></td>
        <td>Rs ${Number(c.price).toFixed(2)}</td>
        <td><input data-idx="${idx}" class="qty-input" type="number" min="1" value="${c.qty}" /></td>
        <td class="right">Rs ${amount.toFixed(2)}</td>
        <td><button data-del="${idx}" class="btn">Remove</button></td>`;
      cartBody.appendChild(tr);
    });
    subtotalEl.textContent = 'Rs ' + subtotal.toFixed(2);
    const discount = Number(discountEl.value) || 0;
    const taxPercent = Number(taxEl.value) || 0;
    const taxAmt = ((subtotal - discount) * taxPercent) / 100;
    totalEl.textContent = 'Rs ' + (subtotal - discount + taxAmt).toFixed(2);

    qsa('.qty-input').forEach(el => el.onchange = e => { const i = Number(e.target.dataset.idx); cart[i].qty = Number(e.target.value); renderCart(); });
    qsa('[data-del]').forEach(el => el.onclick = e => { const i = Number(e.target.dataset.del); cart.splice(i,1); renderCart(); });
  }

  function buildInvoice() {
    const subtotal = Number(subtotalEl.textContent.replace(/[Rs, ]/g,'')) || 0;
    const discount = Number(discountEl.value) || 0;
    const taxPercent = Number(taxEl.value) || 0;
    const taxAmt = ((subtotal - discount) * taxPercent)/100;
    const total = subtotal - discount + taxAmt;
    return {
      invoiceNumber: (document.querySelector('#invoice-number').value || 'INV-' + Date.now()),
      date: new Date().toISOString(),
      customer: { name: document.querySelector('#cust-name').value, phone: document.querySelector('#cust-phone').value },
      items: cart.map(c => ({ code: c.code, name: c.name, price: c.price, qty: c.qty, amount: c.price*c.qty })),
      subtotal, discount, tax: taxAmt, total
    };
  }

  function saveInvoiceToLocal(inv) {
    const arr = JSON.parse(localStorage.getItem(invoicesKey) || '[]');
    arr.push(inv);
    localStorage.setItem(invoicesKey, JSON.stringify(arr, null, 2));
    alert('Invoice saved locally');
    renderSavedInvoices();
  }

  function renderSavedInvoices() {
    const box = qs('#saved-invoices');
    const arr = JSON.parse(localStorage.getItem(invoicesKey) || '[]');
    if (!arr.length) { box.innerHTML = '<div class="muted">No saved invoices</div>'; return; }
    box.innerHTML = '';
    arr.slice().reverse().forEach((inv, i) => {
      const d = document.createElement('div');
      d.className = 'saved-item';
      d.innerHTML = `<div><strong>${inv.invoiceNumber}</strong> <span class="muted">${new Date(inv.date).toLocaleString()}</span></div>
        <div><button class="btn" data-load="${arr.length-1-i}">Load</button> <button class="btn" data-delete="${arr.length-1-i}">Delete</button></div>`;
      box.appendChild(d);
    });
    qsa('[data-load]').forEach(el => el.onclick = e => {
      const idx = Number(e.target.dataset.load); const arr = JSON.parse(localStorage.getItem(invoicesKey) || '[]'); const inv = arr[idx]; loadInvoice(inv);
    });
    qsa('[data-delete]').forEach(el => el.onclick = e => {
      const idx = Number(e.target.dataset.delete); const arr = JSON.parse(localStorage.getItem(invoicesKey) || '[]'); arr.splice(idx,1); localStorage.setItem(invoicesKey, JSON.stringify(arr,null,2)); renderSavedInvoices();
    });
  }

  function loadInvoice(inv) {
    document.querySelector('#invoice-number').value = inv.invoiceNumber;
    document.querySelector('#cust-name').value = inv.customer?.name || '';
    document.querySelector('#cust-phone').value = inv.customer?.phone || '';
    cart = inv.items.map(it => ({ code: it.code, name: it.name, price: it.price, qty: it.qty }));
    renderCart();
    alert('Invoice loaded');
  }

  // actions
  btnLoadSample.addEventListener('click', () => {
    if (!confirm('Load sample products? This will overwrite current in-memory products.')) return;
    // sample products
    products = [
      { code: 'P001', name: 'Paracetamol 500mg', price: 50, stock: 120, category: 'Analgesic' },
      { code: 'P002', name: 'Amoxicillin 250mg', price: 120, stock: 60, category: 'Antibiotic' },
      { code: 'P003', name: 'Vitamin C 500mg', price: 80, stock: 80, category: 'Supplement' },
      { code: 'P004', name: 'Cough Syrup 100ml', price: 220, stock: 40, category: 'Respiratory' }
    ];
    saveProducts(); renderCategories(); renderProducts(); alert('Sample products loaded and saved to localStorage');
  });

  btnAddProduct.addEventListener('click', () => {
    const code = prompt('Product code (unique)'); if (!code) return;
    const name = prompt('Product name'); if (!name) return;
    const price = Number(prompt('Price')) || 0;
    const stock = Number(prompt('Stock')) || 0;
    const category = prompt('Category') || '';
    products.push({ code, name, price, stock, category });
    saveProducts(); renderCategories(); renderProducts();
  });

  btnSaveProducts.addEventListener('click', () => { saveProducts(); alert('Products saved to localStorage'); });

  searchInput.addEventListener('input', e => renderProducts(e.target.value));
  categorySel.addEventListener('change', () => renderProducts(searchInput.value));

  btnSaveInvoice.addEventListener('click', () => {
    if (!cart.length) return alert('Cart empty');
    const inv = buildInvoice();
    saveInvoiceToLocal(inv);
  });

  btnExportJSON.addEventListener('click', () => {
    if (!cart.length) return alert('Cart empty');
    const inv = buildInvoice();
    const blob = new Blob([JSON.stringify(inv,null,2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = inv.invoiceNumber + '.json'; a.click();
  });

  btnExportCSV.addEventListener('click', () => {
    if (!cart.length) return alert('Cart empty');
    const inv = buildInvoice();
    const lines = ['Invoice,Date,Customer,Phone,ItemCode,Item,Price,Qty,Amount'];
    inv.items.forEach(it => lines.push([inv.invoiceNumber, inv.date, inv.customer.name||'', inv.customer.phone||'', it.code, it.name, it.price, it.qty, it.amount].map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = inv.invoiceNumber + '.csv'; a.click();
  });

  btnPrint.addEventListener('click', () => {
    if (!cart.length) return alert('Cart empty');
    const inv = buildInvoice();
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>${inv.invoiceNumber}</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid #ddd}</style></head><body><h2>Zubair Medicine</h2><div>Invoice: ${inv.invoiceNumber}</div><div>Date: ${new Date(inv.date).toLocaleString()}</div><div>Customer: ${inv.customer.name||''} ${inv.customer.phone?'- '+inv.customer.phone:''}</div><br><table><tr><th>Item</th><th>Price</th><th>Qty</th><th>Amount</th></tr>${inv.items.map(it=>`<tr><td>${it.name}</td><td>Rs ${it.price.toFixed(2)}</td><td>${it.qty}</td><td>Rs ${it.amount.toFixed(2)}</td></tr>`).join('')}</table><h3>Total: Rs ${inv.total.toFixed(2)}</h3><script>window.print();</script></body></html>`);
    w.document.close();
  });

  btnClear.addEventListener('click', () => { if (confirm('Clear cart?')) { cart = []; renderCart(); } });

  // initial load
  loadProducts();
  renderCategories();
  renderProducts();
  renderCart();
  renderSavedInvoices();

  // expose for debugging
  window.zubairApp = { productsKey, invoicesKey, getProducts: () => products, getCart: () => cart };
})();
