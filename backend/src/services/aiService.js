import env from '../config/env.js';
import { getOpenAIClient, isOpenAIConfigured } from '../config/openai.js';
import { getUserCompanyName } from '../utils/companyScope.js';
import { AI_TOOL_REGISTRY } from './aiInventoryTools.js';
import logger from '../utils/logger.js';

const INVENTORY_KEYWORDS = [
  'stock',
  'inventory',
  'product',
  'products',
  'sku',
  'item',
  'items',
  'reorder',
  'order',
  'low',
  'out of stock',
  'supplier',
  'suppliers',
  'vendor',
  'category',
  'categories',
  'warehouse',
  'value',
  'worth',
  'cost',
  'price',
  'quantity',
  'units',
  'transaction',
  'transactions',
  'movement',
  'received',
  'dispatched',
  'summary',
  'report',
  'alert',
  'alerts',
  'highest',
  'lowest',
  'available',
  'total',
  'restock',
  'valve',
  'sensor',
  'bearing',
  'relay',
  'glove',
  'hose',
  'hydraulic',
  'electrical',
  'ppe',
];

const isInventoryRelatedQuestion = (prompt = '') => {
  const lower = prompt.toLowerCase();
  if (INVENTORY_KEYWORDS.some((kw) => lower.includes(kw))) return true;
  // Detect SKU-like patterns such as HYD-1042 or BRG-3310
  if (/\b[a-z]{2,5}-\d{2,6}\b/i.test(prompt)) return true;
  return false;
};

const extractSkuOrProductHint = (prompt) => {
  const skuMatch = prompt.match(/\b([a-z]{2,6}-\d{2,6})\b/i);
  if (skuMatch) return skuMatch[1];

  const aboutMatch = prompt.match(/(?:about|details (?:for|of)|find|check|price of)\s+([a-z0-9\- ]{2,40})/i);
  if (aboutMatch) return aboutMatch[1].replace(/[?.!]+$/, '').trim();
  return '';
};

const selectRelevantToolCalls = (prompt) => {
  const q = prompt.toLowerCase();
  const calls = [];

  if (q.includes('summary') || q.includes('overview')) {
    calls.push('getTotalInventory', 'getInventoryValue', 'getCategoryInventorySummary', 'getLowStockProducts', 'getOutOfStockProducts');
    return calls;
  }

  if (q.includes('out of stock') || q.includes('zero')) calls.push('getOutOfStockProducts');
  if (q.includes('running low') || q.includes('low stock') || q.includes('low')) calls.push('getLowStockProducts');
  if (q.includes('reorder') || q.includes('restock')) calls.push('getReorderRecommendations');
  if (q.includes('highest') || q.includes('most quantity') || q.includes('top stock')) calls.push('getHighestQuantityProducts');
  if (q.includes('category') || q.includes('categories')) calls.push('getCategoryInventorySummary');
  if (q.includes('value') || q.includes('worth') || q.includes('valuation')) calls.push('getInventoryValue');
  if (q.includes('how much') || q.includes('how many') || q.includes('total stock') || q.includes('available')) {
    calls.push('getTotalInventory');
  }
  if (q.includes('stock-in') || q.includes('stock in') || q.includes('stock-out') || q.includes('stock out')) {
    calls.push('getStockInOutSummary');
  }
  if (q.includes('transaction') || q.includes('movement') || q.includes('latest') || q.includes('recent')) {
    calls.push('getStockTransactions');
  }

  const productHint = extractSkuOrProductHint(prompt);
  if (productHint) calls.push(['getProductDetails', productHint]);

  if (calls.length === 0) {
    calls.push('getTotalInventory', 'getInventoryValue', 'getLowStockProducts', 'getOutOfStockProducts');
  }

  return calls;
};

const runSelectedTools = async (user, prompt) => {
  const selected = selectRelevantToolCalls(prompt);
  const unique = [];
  const seen = new Set();

  for (const entry of selected) {
    const key = Array.isArray(entry) ? `${entry[0]}:${entry[1]}` : entry;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(entry);
    }
  }

  const results = {};
  await Promise.all(
    unique.map(async (entry) => {
      if (Array.isArray(entry)) {
        const [toolName, arg] = entry;
        results[toolName] = await AI_TOOL_REGISTRY[toolName](user, arg);
      } else {
        results[entry] = await AI_TOOL_REGISTRY[entry](user);
      }
    })
  );

  return results;
};

const formatUsd = (value = 0) =>
  `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const buildStructuredFallback = (prompt, toolResults, companyName) => {
  const q = prompt.toLowerCase();
  const scopeLabel = companyName ? ` for **${companyName}**` : '';
  const note =
    '\n\n_Answered from live MongoDB tool results. Set `OPENAI_API_KEY` in `backend/.env` to enable OpenAI natural-language responses._';

  if (toolResults.getProductDetails?.found) {
    const lines = toolResults.getProductDetails.products.map(
      (p) =>
        `- **${p.sku} — ${p.name}**: **${p.quantity} ${p.unit}** (min: ${p.minStockLevel}) · Purchase: ${formatUsd(p.purchasePrice)} · Selling: ${formatUsd(p.sellingPrice)} · Supplier: ${p.supplier} · Status: ${p.status.replaceAll('_', ' ')}`
    );
    return `**Matching Product Details${scopeLabel}:**\n${lines.join('\n')}${note}`;
  }

  if (q.includes('out of stock') && toolResults.getOutOfStockProducts) {
    const data = toolResults.getOutOfStockProducts;
    if (data.count === 0) {
      return `No products are currently out of stock${scopeLabel}.${note}`;
    }
    const lines = data.products.map(
      (p) => `- **${p.sku}** — ${p.name} (0 ${p.unit}, min: ${p.minStockLevel}) · Suggested reorder: **+${p.suggestedReorderQty} ${p.unit}** from ${p.supplier}`
    );
    return `**Out of Stock Products (${data.count})${scopeLabel}:**\n${lines.join('\n')}${note}`;
  }

  if ((q.includes('low') || q.includes('running low')) && toolResults.getLowStockProducts) {
    const data = toolResults.getLowStockProducts;
    if (data.count === 0) {
      return `No products are currently in the low-stock warning range${scopeLabel}.${note}`;
    }
    const lines = data.products.map(
      (p) => `- **${p.sku}** — ${p.name}: **${p.quantity} / ${p.minStockLevel} ${p.unit}** (Supplier: ${p.supplier})`
    );
    return `**Products Running Low (${data.count})${scopeLabel}:**\n${lines.join('\n')}${note}`;
  }

  if (toolResults.getReorderRecommendations && q.includes('reorder')) {
    const data = toolResults.getReorderRecommendations;
    if (data.count === 0) {
      return `All products${scopeLabel} are currently above their minimum stock level. No reorders needed.${note}`;
    }
    const lines = data.recommendations.map(
      (r) => `- **${r.sku}** (${r.name}): Order **+${r.suggestedReorderQty} ${r.unit}** (~${formatUsd(r.estimatedReorderCost)}) from ${r.supplier}`
    );
    return `**Reorder Recommendations (${data.count})${scopeLabel}:**\n${lines.join('\n')}\n\nTotal Estimated Reorder Cost: **${formatUsd(data.totalEstimatedCost)}**${note}`;
  }

  if (toolResults.getHighestQuantityProducts) {
    const data = toolResults.getHighestQuantityProducts;
    if (data.count === 0) {
      return `No products are currently stored${scopeLabel}.${note}`;
    }
    const lines = data.products.map(
      (p) => `- **${p.sku}** — ${p.name}: **${p.quantity.toLocaleString()} ${p.unit}** (${p.category})`
    );
    return `**Products With Highest Quantity${scopeLabel}:**\n${lines.join('\n')}${note}`;
  }

  if (toolResults.getStockInOutSummary) {
    const s = toolResults.getStockInOutSummary;
    return `**Stock-In & Stock-Out Summary${scopeLabel}:**\n- **Stock In:** ${s.stockIn.totalUnits.toLocaleString()} units across ${s.stockIn.transactions} transaction(s) (${formatUsd(s.stockIn.totalValue)})\n- **Stock Out:** ${s.stockOut.totalUnits.toLocaleString()} units across ${s.stockOut.transactions} transaction(s) (${formatUsd(s.stockOut.totalValue)})\n- **Adjustments:** ${s.adjustments.transactions} event(s)\n- **Net Unit Flow:** ${s.netUnitFlow >= 0 ? '+' : ''}${s.netUnitFlow.toLocaleString()} units${note}`;
  }

  if (toolResults.getStockTransactions) {
    const data = toolResults.getStockTransactions;
    if (data.count === 0) {
      return `No stock transactions have been recorded${scopeLabel} yet.${note}`;
    }
    const lines = data.transactions.map(
      (tx) => `- **${tx.type}** · **${tx.sku}** (${tx.productName}) — ${tx.quantity} ${tx.unit} (${tx.previousStock} → ${tx.updatedStock})`
    );
    return `**Latest Stock Transactions (${data.count})${scopeLabel}:**\n${lines.join('\n')}${note}`;
  }

  if (toolResults.getCategoryInventorySummary && q.includes('category')) {
    const data = toolResults.getCategoryInventorySummary;
    if (!data.highestCategory) return `No category inventory data is available${scopeLabel}.${note}`;
    const lines = data.categories.map(
      (c) => `- **${c.name}**: ${c.totalUnits.toLocaleString()} units (${c.skuCount} SKUs · ${formatUsd(c.totalValue)})`
    );
    return `**Highest Inventory Category:** **${data.highestCategory.name}** (${data.highestCategory.totalUnits.toLocaleString()} units)\n\n${lines.join('\n')}${note}`;
  }

  if (toolResults.getInventoryValue && q.includes('value') && !q.includes('summary')) {
    const v = toolResults.getInventoryValue;
    return `**Inventory Valuation${scopeLabel}:**\n- Total Cost Value: **${formatUsd(v.totalInventoryValueAtCost)}**\n- Potential Sales Value: **${formatUsd(v.potentialSalesValue)}**\n- Across **${v.totalProducts}** registered SKUs.${note}`;
  }

  const tot = toolResults.getTotalInventory;
  const val = toolResults.getInventoryValue;
  const cat = toolResults.getCategoryInventorySummary;
  const lines = [];
  if (tot) {
    lines.push(`- Total Products: **${tot.totalProducts}**`);
    lines.push(`- Total Available Stock: **${tot.totalUnitsAvailable.toLocaleString()} units**`);
    lines.push(`- Healthy SKUs: **${tot.healthyStockProducts}**`);
    lines.push(`- Low Stock SKUs: **${tot.lowStockProducts}**`);
    lines.push(`- Out of Stock SKUs: **${tot.outOfStockProducts}**`);
  }
  if (val) {
    lines.push(`- Total Inventory Value (at cost): **${formatUsd(val.totalInventoryValueAtCost)}**`);
  }
  if (cat?.highestCategory) {
    lines.push(`- Highest Inventory Category: **${cat.highestCategory.name}** (${cat.highestCategory.totalUnits.toLocaleString()} units)`);
  }

  return `**Inventory Summary${scopeLabel}**\n${lines.join('\n')}${note}`;
};

const buildSystemPrompt = (companyName) => `You are SmartStock AI, a specialized industrial inventory management assistant for ${companyName || 'this company'}.

STRICT RULES:
1. Answer ONLY using the verified backend database tool results provided in JSON below.
2. NEVER invent, guess, or fabricate product names, SKUs, quantities, suppliers, prices, or transactions.
3. If requested information is missing or empty in the provided JSON, clearly tell the user that it is not available in their company's inventory records.
4. Keep responses concise, structured, and actionable for industrial managers using bullet points where helpful.
5. If a question is unrelated to inventory, warehouses, products, suppliers, or stock transactions, politely explain that you specialize in industrial inventory management.
6. Only discuss this authenticated company's data.`;

export const generateInventoryAssistantReply = async ({ user, prompt, history = [] }) => {
  const companyName = getUserCompanyName(user);

  // Guard rail: politely refuse clearly unrelated topics before querying DB or OpenAI
  if (!isInventoryRelatedQuestion(prompt)) {
    return {
      content:
        'I specialize exclusively in **industrial inventory management** for SmartStock AI. Please ask me about your products, stock levels, low-stock alerts, out-of-stock items, suppliers, reorder suggestions, inventory valuation, or stock transactions.',
      metadata: {
        model: 'scope-guard',
        source: 'local-fallback',
      },
    };
  }

  // Call ONLY predefined, validated, company-scoped backend functions
  const toolResults = await runSelectedTools(user, prompt);

  if (!isOpenAIConfigured()) {
    return {
      content: buildStructuredFallback(prompt, toolResults, companyName),
      metadata: {
        model: 'smartstock-local-data',
        source: 'local-fallback',
      },
    };
  }

  const client = getOpenAIClient();
  const boundedHistory = history.slice(-8).map((msg) => ({
    role: msg.role,
    content: String(msg.content || '').slice(0, 1000),
  }));

  try {
    const completion = await client.chat.completions.create({
      model: env.openaiModel,
      temperature: 0.2,
      max_tokens: 700,
      messages: [
        { role: 'system', content: buildSystemPrompt(companyName) },
        {
          role: 'system',
          content: `VERIFIED COMPANY INVENTORY DATA (JSON):\n${JSON.stringify(toolResults)}`,
        },
        ...boundedHistory,
        { role: 'user', content: prompt },
      ],
    });

    const reply =
      completion.choices?.[0]?.message?.content?.trim() ||
      'I could not generate a response from your inventory data. Please try again.';

    return {
      content: reply,
      metadata: {
        model: completion.model || env.openaiModel,
        source: 'openai',
      },
    };
  } catch (error) {
    logger.error(`OpenAI API request failed: ${error.message}`);
    return {
      content: `${buildStructuredFallback(prompt, toolResults, companyName)}\n\n_(OpenAI API temporarily unavailable: ${error.message})_`,
      metadata: {
        model: env.openaiModel,
        source: 'local-fallback',
      },
    };
  }
};
