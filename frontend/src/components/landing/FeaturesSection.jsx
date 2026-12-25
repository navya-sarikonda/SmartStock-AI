import {
  Package,
  Activity,
  BellRing,
  Truck,
  FileBarChart2,
  Sparkles,
} from 'lucide-react';
import './FeaturesSection.css';

const FEATURES = [
  {
    code: 'MOD-01',
    icon: Package,
    title: 'Product Management',
    description:
      'Maintain structured records for finished goods, spare parts, and raw materials with SKU codes, unit costs, categories, and exact zone-aisle-bin locations.',
    tags: ['SKU Catalog', 'Categories', 'Bin Mapping'],
  },
  {
    code: 'MOD-02',
    icon: Activity,
    title: 'Real-Time Stock Tracking',
    description:
      'Monitor stock availability as items enter, leave, or transfer across your facility. Every adjustment creates an immutable timestamped movement audit log.',
    tags: ['Stock In / Out', 'Audit Trail', 'Live Sync'],
  },
  {
    code: 'MOD-03',
    icon: BellRing,
    title: 'Low Stock Alerts',
    description:
      'Define minimum safety stock thresholds per SKU and automatically surface warning and critical out-of-stock alerts before shortages disrupt production lines.',
    tags: ['Thresholds', 'Zero-Stock Flags', 'Priority View'],
  },
  {
    code: 'MOD-04',
    icon: Truck,
    title: 'Supplier Management',
    description:
      'Centralize approved vendors, contact personnel, email and phone details, active status, and procurement lead times linked directly to your SKU catalog.',
    tags: ['Vendor Directory', 'Lead Times', 'SKU Links'],
  },
  {
    code: 'MOD-05',
    icon: FileBarChart2,
    title: 'Inventory Reports',
    description:
      'Turn raw warehouse data into clear operational summaries — track total units on hand, valuation by category, critical stock exposure, and movement velocity.',
    tags: ['KPI Dashboard', 'Valuation', 'Category Split'],
  },
  {
    code: 'MOD-06',
    icon: Sparkles,
    title: 'AI Inventory Assistant',
    description:
      'Ask natural-language questions powered by OpenAI and live MongoDB data. Identify urgent reorders, calculate order quantities, and summarize stock risks instantly.',
    tags: ['OpenAI API', 'Live Context', 'Reorder Math'],
    featured: true,
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="lp-section">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-eyebrow">Platform Capabilities</span>
          <h2 className="lp-section-title">Everything industrial teams need to control stock</h2>
          <p className="lp-section-subtitle">
            Six purpose-built modules engineered to replace brittle spreadsheets with reliable
            inventory records, supplier visibility, and AI-guided replenishment.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.code}
                className={`feature-card ${feature.featured ? 'featured' : ''}`}
              >
                <div className="feature-card-top">
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <span className="feature-code">{feature.code}</span>
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-desc">{feature.description}</p>
                <div className="feature-tag-row">
                  {feature.tags.map((tag) => (
                    <span key={tag} className="feature-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;

