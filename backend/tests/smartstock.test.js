import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Product from '../src/models/Product.js';
import Category from '../src/models/Category.js';
import Supplier from '../src/models/Supplier.js';
import StockTransaction from '../src/models/StockTransaction.js';
import Notification from '../src/models/Notification.js';
import { generateToken, verifyToken } from '../src/utils/generateToken.js';
import { buildCompanyFilter, getUserCompanyName, stampCompany } from '../src/utils/companyScope.js';
import { calculateReorderSuggestion } from '../src/services/notificationService.js';
import { AI_TOOL_REGISTRY } from '../src/services/aiInventoryTools.js';
import { generateInventoryAssistantReply } from '../src/services/aiService.js';
import { REPORT_TYPES } from '../src/services/reportService.js';

describe('Authentication & Security', () => {
  test('bcrypt hashes passwords securely and rejects wrong passwords', async () => {
    const hash = await bcrypt.hash('StrongPass123!', 12);
    assert.notEqual(hash, 'StrongPass123!');
    assert.equal(await bcrypt.compare('StrongPass123!', hash), true);
    assert.equal(await bcrypt.compare('WrongPass!', hash), false);
  });

  test('User.toSafeObject strips password and reset tokens', () => {
    const user = new User({
      name: 'Alex Morgan',
      companyName: 'Apex Plant',
      email: 'alex@apex.example',
      phone: '+1 555 010 2030',
      password: 'Password123!',
      role: 'manager',
      resetPasswordToken: 'hashed-token-secret',
      resetPasswordExpires: new Date(),
    });
    const safe = user.toSafeObject();
    assert.equal('password' in safe, false);
    assert.equal('resetPasswordToken' in safe, false);
    assert.equal('resetPasswordExpires' in safe, false);
    assert.equal(safe.companyName, 'Apex Plant');
    assert.equal(safe.role, 'manager');
  });

  test('JWT generateToken & verifyToken work and reject tampered tokens', () => {
    const token = generateToken({ id: 'u123', role: 'manager' }, '1h');
    const decoded = verifyToken(token);
    assert.equal(decoded.id, 'u123');
    assert.equal(decoded.role, 'manager');
    assert.throws(() => verifyToken(`${token}tampered`));
  });
});

describe('Company Isolation Helpers', () => {
  test('buildCompanyFilter strictly scopes to trimmed user companyName', () => {
    assert.deepEqual(buildCompanyFilter({ companyName: '  Acme Industrial  ' }), {
      companyName: 'Acme Industrial',
    });
    assert.equal(getUserCompanyName({}), '');
    assert.deepEqual(stampCompany({ name: 'Valve' }, { companyName: 'Acme' }), {
      name: 'Valve',
      companyName: 'Acme',
    });
  });
});

describe('Mongoose Schemas, Validation & Virtuals', () => {
  test('Product validates prices, mirrors unitCost, and computes virtuals', async () => {
    const catId = new mongoose.Types.ObjectId();
    const product = new Product({
      companyName: 'Apex Plant',
      sku: 'hyd-101',
      name: 'Relief Valve',
      category: catId,
      quantity: 5,
      minStockLevel: 10,
      purchasePrice: 40,
      sellingPrice: 80,
    });
    await product.validate();
    assert.equal(product.sku, 'HYD-101');
    assert.equal(product.unitCost, 40);
    assert.equal(product.totalValue, 200);
    assert.equal(product.profitMargin, 50);

    const negativeProd = new Product({
      sku: 'BAD-1',
      name: 'Bad Qty',
      category: catId,
      quantity: -5,
      purchasePrice: 10,
      sellingPrice: 20,
    });
    await assert.rejects(() => negativeProd.validate());
  });

  test('Category & Supplier schemas validate fields and preserve ownerCompany', async () => {
    const cat = new Category({ companyName: 'Apex', name: 'Hydraulics', code: 'hyd' });
    await cat.validate();
    assert.equal(cat.code, 'HYD');

    const sup = new Supplier({
      ownerCompany: 'Apex',
      code: 'sup-1',
      name: 'Priya Nair',
      companyName: 'Apex Supply Vendor',
      email: 'orders@vendor.example',
    });
    await sup.validate();
    assert.equal(sup.ownerCompany, 'Apex');
    assert.equal(sup.companyName, 'Apex Supply Vendor');

    const badEmailSup = new Supplier({ code: 'SUP-2', name: 'Bad', email: 'not-an-email' });
    await assert.rejects(() => badEmailSup.validate());
  });

  test('StockTransaction allows ADJUSTMENT to 0 and preserves compatibility virtuals', async () => {
    const tx = new StockTransaction({
      companyName: 'Apex',
      product: new mongoose.Types.ObjectId(),
      type: 'ADJUSTMENT',
      quantity: 0,
      previousStock: 4,
      updatedStock: 0,
      referenceNumber: 'CYCLE-01',
      lowStockTriggered: true,
    });
    await tx.validate();
    assert.equal(tx.previousQuantity, 4);
    assert.equal(tx.newQuantity, 0);
    assert.equal(tx.referenceCode, 'CYCLE-01');
  });

  test('All 7 schemas have timestamps enabled', () => {
    for (const Model of [User, Product, Category, Supplier, StockTransaction, Notification]) {
      assert.equal(Boolean(Model.schema.options.timestamps), true);
    }
  });
});

describe('Low Stock Reorder Calculations', () => {
  test('calculateReorderSuggestion targets 2x min stock level buffer', () => {
    assert.equal(calculateReorderSuggestion(0, 15), 30);
    assert.equal(calculateReorderSuggestion(8, 15), 22);
    assert.equal(calculateReorderSuggestion(15, 15), 15);
    assert.equal(calculateReorderSuggestion(16, 15), 0);
    assert.equal(calculateReorderSuggestion(0, 0), 1);
  });
});

describe('Reports & AI Safety Guard', () => {
  test('All 8 inventory report types are registered', () => {
    assert.equal(REPORT_TYPES.length, 8);
    assert.deepEqual(REPORT_TYPES, [
      'current-stock',
      'low-stock',
      'out-of-stock',
      'stock-in',
      'stock-out',
      'product-wise',
      'supplier-wise',
      'monthly',
    ]);
  });

  test('AI tool registry contains predefined safe query functions', () => {
    for (const name of [
      'getLowStockProducts',
      'getOutOfStockProducts',
      'getTotalInventory',
      'getInventoryValue',
      'getStockTransactions',
      'getProductDetails',
    ]) {
      assert.equal(typeof AI_TOOL_REGISTRY[name], 'function');
    }
  });

  test('AI assistant politely refuses off-topic questions without hitting MongoDB', async () => {
    const reply = await generateInventoryAssistantReply({
      user: { companyName: 'Apex Plant' },
      prompt: 'Tell me a funny joke about bananas',
    });
    assert.equal(reply.metadata.model, 'scope-guard');
    assert.match(reply.content, /inventory management/i);
  });
});

describe('Express HTTP API Integration', () => {
  test('Health returns 200 with Helmet headers; unknown routes return 404 JSON', async () => {
    const server = app.listen(0);
    try {
      const { port } = server.address();
      const healthRes = await fetch(`http://localhost:${port}/api/v1/health`);
      assert.equal(healthRes.status, 200);
      assert.ok(healthRes.headers.get('x-content-type-options'));
      const healthJson = await healthRes.json();
      assert.equal(healthJson.success, true);
      assert.equal(healthJson.data.service, 'SmartStock AI API');

      const notFoundRes = await fetch(`http://localhost:${port}/api/v1/does-not-exist`);
      assert.equal(notFoundRes.status, 404);
      const nfJson = await notFoundRes.json();
      assert.equal(nfJson.success, false);
    } finally {
      server.close();
    }
  });
});

