import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';
import { syncAllAlerts } from '../services/notificationService.js';
import logger from '../utils/logger.js';

const seed = async () => {
  if (!env.mongoUri) {
    logger.error('MONGODB_URI is required in backend/.env to run the seed script.');
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    process.exit(1);
  }

  logger.info('Seeding SmartStock AI sample data...');

  const adminEmail = 'admin@smartstock.ai';
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Alex Morgan',
      companyName: 'SmartStock Demo Plant',
      email: adminEmail,
      password: 'Password123!',
      role: 'admin',
      department: 'Operations Management',
    });
  }

  const categoriesData = [
    { name: 'Hydraulic Components', code: 'HYD', description: 'Valves, pumps, and cylinders', color: '#2563eb' },
    { name: 'Electrical & Sensors', code: 'ELC', description: 'PLCs, relays, and proximity sensors', color: '#0891b2' },
    { name: 'Bearings & Fasteners', code: 'BRG', description: 'Industrial bearings, bolts, and washers', color: '#7c3aed' },
    { name: 'Safety & PPE', code: 'PPE', description: 'Protective gear and lockout kits', color: '#059669' },
  ];

  const seedCompany = adminUser.companyName || 'SmartStock Demo Plant';
  const categories = [];
  for (const cat of categoriesData) {
    const doc = await Category.findOneAndUpdate(
      { code: cat.code },
      { ...cat, companyName: seedCompany },
      {
        upsert: true,
        new: true,
      }
    );
    categories.push(doc);
  }

  const suppliersData = [
    {
      name: 'Priya Nair',
      companyName: 'Apex Industrial Supply',
      code: 'SUP-APX',
      contactPerson: 'Priya Nair',
      email: 'orders@apexindustrial.example',
      phone: '+1-555-0142',
      address: '1200 Freight Blvd, Houston, TX',
      suppliedProducts: ['Hydraulic Valves', 'Hose Assemblies', 'Safety Gloves'],
      leadTimeDays: 5,
    },
    {
      name: 'Henrik Lind',
      companyName: 'Nordic Precision Parts',
      code: 'SUP-NPP',
      contactPerson: 'Henrik Lind',
      email: 'sales@nordicprecision.example',
      phone: '+1-555-0188',
      address: '440 Harbor Way, Gothenburg',
      suppliedProducts: ['Ball Bearings', 'Precision Fasteners'],
      leadTimeDays: 10,
    },
    {
      name: 'David Chen',
      companyName: 'VoltLine Automation',
      code: 'SUP-VLA',
      contactPerson: 'David Chen',
      email: 'supply@voltline.example',
      phone: '+1-555-0193',
      address: '890 Circuit Ave, Austin, TX',
      suppliedProducts: ['Proximity Sensors', 'Solid State Relays', 'PLC Modules'],
      leadTimeDays: 7,
    },
  ];

  const suppliers = [];
  for (const sup of suppliersData) {
    const doc = await Supplier.findOneAndUpdate(
      { code: sup.code },
      { ...sup, ownerCompany: seedCompany },
      {
        upsert: true,
        new: true,
      }
    );
    suppliers.push(doc);
  }

  const [hyd, elc, brg, ppe] = categories;
  const [apex, nordic, volt] = suppliers;

  const productsData = [
    {
      sku: 'HYD-1042',
      name: 'High-Pressure Relief Valve 3/4"',
      category: hyd._id,
      supplier: apex._id,
      quantity: 8,
      minStockLevel: 15,
      unit: 'pcs',
      purchasePrice: 124.5,
      sellingPrice: 165.0,
      unitCost: 124.5,
      location: { zone: 'A', aisle: '02', bin: '14' },
    },
    {
      sku: 'ELC-2091',
      name: 'Inductive Proximity Sensor M12',
      category: elc._id,
      supplier: volt._id,
      quantity: 42,
      minStockLevel: 20,
      unit: 'pcs',
      purchasePrice: 38.0,
      sellingPrice: 55.0,
      unitCost: 38.0,
      location: { zone: 'B', aisle: '01', bin: '07' },
    },
    {
      sku: 'BRG-3310',
      name: 'Deep Groove Ball Bearing 6205-2RS',
      category: brg._id,
      supplier: nordic._id,
      quantity: 0,
      minStockLevel: 30,
      unit: 'pcs',
      purchasePrice: 14.25,
      sellingPrice: 22.0,
      unitCost: 14.25,
      location: { zone: 'C', aisle: '04', bin: '22' },
    },
    {
      sku: 'PPE-4015',
      name: 'Cut-Resistant Kevlar Gloves (L)',
      category: ppe._id,
      supplier: apex._id,
      quantity: 115,
      minStockLevel: 40,
      unit: 'pairs',
      purchasePrice: 11.75,
      sellingPrice: 19.5,
      unitCost: 11.75,
      location: { zone: 'D', aisle: '01', bin: '03' },
    },
    {
      sku: 'ELC-2204',
      name: '24V DC Solid State Relay Module',
      category: elc._id,
      supplier: volt._id,
      quantity: 6,
      minStockLevel: 12,
      unit: 'pcs',
      purchasePrice: 54.0,
      sellingPrice: 78.0,
      unitCost: 54.0,
      location: { zone: 'B', aisle: '03', bin: '11' },
    },
    {
      sku: 'HYD-1180',
      name: 'Hydraulic Hose Assembly 2m',
      category: hyd._id,
      supplier: apex._id,
      quantity: 27,
      minStockLevel: 10,
      unit: 'pcs',
      purchasePrice: 68.4,
      sellingPrice: 95.0,
      unitCost: 68.4,
      location: { zone: 'A', aisle: '05', bin: '02' },
    },
  ];

  for (const prod of productsData) {
    const existing = await Product.findOne({ sku: prod.sku });
    if (!existing) {
      const created = await Product.create({
        ...prod,
        companyName: seedCompany,
        lastRestockedAt: prod.quantity > 0 ? new Date() : null,
      });
      await StockTransaction.create({
        companyName: seedCompany,
        product: created._id,
        type: 'IN',
        quantity: Math.max(1, created.quantity),
        previousStock: 0,
        updatedStock: created.quantity,
        supplier: created.supplier || null,
        purchasePrice: created.purchasePrice ?? created.unitCost ?? 0,
        totalValue: Number(
          (Math.max(1, created.quantity) * (created.purchasePrice ?? created.unitCost ?? 0)).toFixed(2)
        ),
        transactionDate: new Date(),
        referenceNumber: 'SEED-INIT',
        reason: 'Initial demo stock seed',
        lowStockTriggered: created.quantity <= created.minStockLevel,
        performedBy: adminUser._id,
      });
    }
  }

  await syncAllAlerts();

  logger.info('Seed completed successfully.');
  logger.info('Demo login -> Email: admin@smartstock.ai | Password: Password123!');
  await disconnectDatabase();
};

seed().catch(async (error) => {
  logger.error(`Seed failed: ${error.message}`);
  await disconnectDatabase();
  process.exit(1);
});

