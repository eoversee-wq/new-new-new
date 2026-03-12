const Anthropic = require('@anthropic-ai/sdk');
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function categorizeTransaction(description, amount, type) {
  const r = await client.messages.create({ model: 'claude-sonnet-4-20250514', max_tokens: 300,
    messages: [{ role: 'user', content: 'Expert bookkeeper: categorize this transaction.\n"' + description + '" | $' + amount + ' | ' + type + '\nJSON only: {"category":"...","notes":"..."}\nCategories: Advertising, Bank Fees, Car & Transport, Contractors, Education, Entertainment, Equipment, Food & Meals, Insurance, Interest, Legal & Professional, Office Supplies, Payroll, Rent, Repairs, Software & Subscriptions, Taxes, Travel, Utilities, Sales Revenue, Service Revenue, Other Income, Uncategorized' }]
  });
  try { return JSON.parse(r.content[0].text); } catch(e) { return { category: 'Uncategorized', notes: '' }; }
}

async function generateReport(transactions, period) {
  var lines = transactions.map(function(t) { return t.date + '|' + t.type + '|' + t.category + '|$' + t.amount + '|' + t.description; }).join('\n');
  var r = await client.messages.create({ model: 'claude-sonnet-4-20250514', max_tokens: 2000,
    messages: [{ role: 'user', content: 'Expert bookkeeper: analyze these transactions for ' + period + '. Create a professional financial report.\n\n' + lines + '\n\nInclude: Income vs Expenses, Net P&L, Category breakdown, Top spending, Insights, Tax deductions, Cash flow health.' }]
  });
  return r.content[0].text;
}

async function generateSocialPost(platform) {
  var guides = { instagram: 'Instagram: emojis, engaging caption, CTA, 15-20 hashtags, under 2200 chars', tiktok: 'TikTok: hook first line, trending hashtags, under 300 chars', twitter: 'Twitter: under 280 chars, punchy, 2-3 hashtags', linkedin: 'LinkedIn: professional thought leadership, 1-3 paragraphs, 3-5 hashtags' };
  var topics = ['Why small businesses lose money without bookkeeping','AI revolutionizing small business accounting','Tax deductions freelancers miss','Hidden cost of messy books at tax time','How to know if your business is profitable','Receipt tracking saves thousands','Bookkeeping mistakes that trigger audits','Automated bookkeeping saves 10+ hours/month','Cash flow tips for small businesses','The bookkeeping checklist every entrepreneur needs'];
  var topic = topics[Math.floor(Math.random() * topics.length)];
  var r = await client.messages.create({ model: 'claude-sonnet-4-20250514', max_tokens: 1000,
    messages: [{ role: 'user', content: 'Social media expert for LedgrAI (AI bookkeeping platform). Create a ' + (guides[platform] || guides.instagram) + '\n\nTopic: ' + topic + '\nVoice: Friendly, expert, relatable. Target: small business owners, freelancers. Subtly mention LedgrAI.\nJSON only: {"content":"...","hashtags":"..."}' }]
  });
  try { return JSON.parse(r.content[0].text); } catch(e) { return { content: r.content[0].text, hashtags: '#bookkeeping #AI #smallbusiness' }; }
}

async function aiChat(message, context) {
  var r = await client.messages.create({ model: 'claude-sonnet-4-20250514', max_tokens: 1000,
    system: 'You are LedgrAI, an expert AI bookkeeping assistant. Help small business owners with bookkeeping, taxes, financial questions, and business advice. Be friendly and actionable. ' + (context || ''),
    messages: [{ role: 'user', content: message }]
  });
  return r.content[0].text;
}

module.exports = { categorizeTransaction, generateReport, generateSocialPost, aiChat };
