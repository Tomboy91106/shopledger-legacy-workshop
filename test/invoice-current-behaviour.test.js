const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

test('invoice totals and GST breakdown match what the customer was billed', () => {
  const items = [
    { id: 10, name: 'Rice', sku: 'RICE-10', hsn: '1006', price: 100, qty: 1 }
  ];
  const ledger = pricing.computeTotals(items, '');
  const printedInvoice = invoice.computeInvoiceFigures({
    id: 10,
    items,
    coupon: '',
    total: ledger.total,
    tax: ledger.tax
  });

  assert.equal(printedInvoice.tax, ledger.tax);
  assert.equal(printedInvoice.total, ledger.total);
});

test('invoice uses the same item HSN slab as the order ledger', () => {
  const items = [
    { id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 1 }
  ];
  const order = {
    id: 1,
    items,
    coupon: '',
    total: 105,
    tax: 5
  };

  const ledger = pricing.computeTotals(items, '');
  const printedInvoice = invoice.computeInvoiceFigures(order);

  assert.equal(ledger.tax, 5);
  assert.equal(ledger.total, 105);
  assert.equal(printedInvoice.tax, 5);
  assert.equal(printedInvoice.total, 105);
});

test('invoice uses the same capped coupon and post-discount GST as the order ledger', () => {
  const items = [
    { id: 2, name: 'Rice', sku: 'RICE-2', hsn: '1006', price: 2000, qty: 1 }
  ];
  const order = {
    id: 2,
    items,
    coupon: 'SAVE10',
    total: 1940,
    tax: 92.5
  };

  const ledger = pricing.computeTotals(items, 'SAVE10');
  const printedInvoice = invoice.computeInvoiceFigures(order);

  assert.equal(ledger.discount, 150);
  assert.equal(ledger.tax, 92.5);
  assert.equal(ledger.total, 1942.5);
  assert.equal(printedInvoice.discount, 150);
  assert.equal(printedInvoice.tax, 92.5);
  assert.equal(printedInvoice.total, 1942.5);
});

test('CURRENT BEHAVIOUR: invoice uses an explicit gstRate only when it is present on the stored line item', () => {
  const order = {
    id: 3,
    items: [
      { id: 3, name: 'Rice', sku: 'RICE-3', hsn: '1006', gstRate: 5, price: 100, qty: 2 }
    ],
    coupon: ''
  };

  const printedInvoice = invoice.computeInvoiceFigures(order);

  assert.equal(printedInvoice.rows[0].gstPercent, 5);
  assert.equal(printedInvoice.tax, 10);
  assert.equal(printedInvoice.total, 210);
});

test('invoice HTML does not flag a mismatch when ledger and invoice use the same figures', () => {
  const order = {
    id: 4,
    date: '29/11/2026',
    status: 'completed',
    customer: 'Walk-in',
    paymentMode: 'cash',
    items: [
      { id: 4, name: 'Rice', sku: 'RICE-4', hsn: '1006', price: 100, qty: 1 }
    ],
    coupon: '',
    total: 105,
    tax: 5
  };

  const html = invoice.render(order);

  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹105\.00/);
});
