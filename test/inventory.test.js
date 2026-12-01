'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('check allows qty equal to sellable stock and rejects qty above it', function () {
  const products = [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 2 }]), {
    ok: false,
    msg: 'A2 Gir Cow Ghee 500ml is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check accepts qty zero (the order route normalizes it to one)', function () {
  const products = [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 0 }]), { ok: true });
});

test('stock 4 with reserved 3 allows buying the 1 sellable unit', function () {
  const products = [{ id: 11, name: 'Byadgi Kashmiri Chilli Powder 500g', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 11, qty: 1 }]), { ok: true });
});

test('reserve then cancel pending order restores stock once and preserves reserved units', function () {
  const products = [{ id: 6, sku: 'DRY-001', name: 'A2 Gir Cow Ghee 500ml', stock: 5, reserved: 2 }];
  const items = [{ id: 6, sku: 'DRY-001', name: 'A2 Gir Cow Ghee 500ml', hsn: '0405', price: 450, qty: 2 }];
  const db = {
    products,
    orders: [{ id: 1007, status: 'pending', paymentMode: 'cash', items, total: 900 }],
    customers: [],
    settlements: [],
    nextOrderId: 1008,
    nextSettlementId: 501
  };

  const before = { stock: products[0].stock, reserved: products[0].reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: products[0].stock, reserved: products[0].reserved };
  const cancelled = orders.cancel(db, 1007, 'test cancellation');
  const afterCancel = { stock: products[0].stock, reserved: products[0].reserved };
  const secondCancel = orders.cancel(db, 1007, 'second attempt');
  const afterSecondCancel = { stock: products[0].stock, reserved: products[0].reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  assert.deepEqual(secondCancel, { ok: false, error: 'Order #1007 is already cancelled' });
  assert.deepEqual(afterSecondCancel, { stock: 5, reserved: 2 });
});

test('REGRESSION: allows the last sellable unit and restores cancelled order stock exactly once', function () {
  const products = [
    { id: 6, sku: 'DRY-001', name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 },
    { id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', stock: 5, reserved: 2 }
  ];
  const items = [{ id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', price: 190, qty: 2 }];
  const db = {
    products,
    orders: [{ id: 1007, status: 'pending', paymentMode: 'cash', items, total: 380 }],
    customers: [],
    settlements: [],
    nextOrderId: 1008,
    nextSettlementId: 501
  };

  const lastUnitCheck = inventory.check(products, [{ id: 6, qty: 1 }]);
  const duplicateLineCheck = inventory.check(products, [{ id: 6, qty: 1 }, { id: 6, qty: 1 }]);
  inventory.reserve(db.products, items);
  const cancelled = orders.cancel(db, 1007, 'regression test');
  const afterFirstCancel = { stock: products[1].stock, reserved: products[1].reserved };
  const secondCancel = orders.cancel(db, 1007, 'duplicate regression attempt');
  const afterSecondCancel = { stock: products[1].stock, reserved: products[1].reserved };

  assert.deepEqual({ lastUnitCheck, duplicateLineCheck, cancelled: cancelled.ok, afterFirstCancel, secondCancel: secondCancel.ok, afterSecondCancel }, {
    lastUnitCheck: { ok: true },
    duplicateLineCheck: {
      ok: false,
      msg: 'A2 Gir Cow Ghee 500ml is out of stock (1 sellable available)'
    },
    cancelled: true,
    afterFirstCancel: { stock: 5, reserved: 2 },
    secondCancel: false,
    afterSecondCancel: { stock: 5, reserved: 2 }
  });
});
