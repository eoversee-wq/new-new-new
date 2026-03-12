var express = require('express');
var router = express.Router();
var uuid = require('uuid');
var database = require('../db/database');
var db = database.db;
var authModule = require('./auth');
var authMiddleware = authModule.authMiddleware;
var aiService = require('../services/ai');
var emailService = require('../services/email');

router.post('/transactions', authMiddleware, async function(req, res) {
  try {
    var date = req.body.date;
    var description = req.body.description;
    var amount = req.body.amount;
    var type = req.body.type;
    var ai = await aiService.categorizeTransaction(description, amount, type);
    var id = uuid.v4();
    db.prepare('INSERT INTO transactions(id,user_id,date,description,amount,type,category,ai_category,ai_notes) VALUES(?,?,?,?,?,?,?,?,?)').run(id, req.user.id, date, description, amount, type, ai.category, ai.category, ai.notes);
    res.json({ id: id, date: date, description: description, amount: amount, type: type, category: ai.category, ai_notes: ai.notes });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.get('/transactions', authMiddleware, function(req, res) {
  var txns = db.prepare('SELECT * FROM transactions WHERE user_id=? ORDER BY date DESC').all(req.user.id);
  res.json({ transactions: txns });
});

router.delete('/transactions/:id', authMiddleware, function(req, res) {
  db.prepare('DELETE FROM transactions WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

router.post('/reports/generate', authMiddleware, async function(req, res) {
  try {
    var ps = req.body.period_start;
    var pe = req.body.period_end;
    var txns = db.prepare('SELECT * FROM transactions WHERE user_id=? AND date>=? AND date<=? ORDER BY date').all(req.user.id, ps, pe);
    if (!txns.length) return res.status(400).json({ error: 'No transactions for this period' });
    var content = await aiService.generateReport(txns, ps + ' to ' + pe);
    var id = uuid.v4();
    db.prepare('INSERT INTO reports(id,user_id,title,type,content,ai_summary,period_start,period_end) VALUES(?,?,?,?,?,?,?,?)').run(id, req.user.id, 'Report: ' + ps + ' to ' + pe, 'financial', content, content.substring(0, 200), ps, pe);
    res.json({ id: id, content: content, period: ps + ' to ' + pe });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.get('/reports', authMiddleware, function(req, res) {
  var reports = db.prepare('SELECT * FROM reports WHERE user_id=? ORDER BY created_at DESC').all(req.user.id);
  res.json({ reports: reports });
});

router.post('/reports/:id/email', authMiddleware, async function(req, res) {
  try {
    var report = db.prepare('SELECT * FROM reports WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
    if (!report) return res.status(404).json({ error: 'Not found' });
    var to = req.body.email || req.user.email;
    await emailService.sendReport(to, report.title, report.content.replace(/\n/g, '<br>'));
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.get('/stats', authMiddleware, function(req, res) {
  var u = req.user.id;
  var income = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE user_id=? AND type='income'").get(u);
  var expenses = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE user_id=? AND type='expense'").get(u);
  var count = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE user_id=?').get(u);
  var cats = db.prepare("SELECT category, SUM(amount) as t FROM transactions WHERE user_id=? AND type='expense' GROUP BY category ORDER BY t DESC").all(u);
  res.json({ income: income.t, expenses: expenses.t, net: income.t - expenses.t, transaction_count: count.c, top_categories: cats });
});

router.post('/chat', authMiddleware, async function(req, res) {
  try {
    var user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
    var s = db.prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as i, COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as e FROM transactions WHERE user_id=?").get(req.user.id);
    var ctx = 'Business: ' + (user.business_name || 'N/A') + '. Income: $' + s.i + '. Expenses: $' + s.e + '. Net: $' + (s.i - s.e) + '.';
    var reply = await aiService.aiChat(req.body.message, ctx);
    res.json({ reply: reply });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.post('/invoices', authMiddleware, function(req, res) {
  var id = uuid.v4();
  db.prepare('INSERT INTO invoices(id,user_id,client_name,client_email,items,total,due_date) VALUES(?,?,?,?,?,?,?)').run(id, req.user.id, req.body.client_name, req.body.client_email || '', JSON.stringify(req.body.items), req.body.total, req.body.due_date || '');
  res.json({ id: id, client_name: req.body.client_name, items: req.body.items, total: req.body.total });
});

router.get('/invoices', authMiddleware, function(req, res) {
  var invoices = db.prepare('SELECT * FROM invoices WHERE user_id=? ORDER BY created_at DESC').all(req.user.id);
  var parsed = invoices.map(function(i) { i.items = JSON.parse(i.items); return i; });
  res.json({ invoices: parsed });
});

module.exports = router;
