var express = require('express');
var router = express.Router();
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var uuid = require('uuid');
var database = require('../db/database');
var db = database.db;
var emailService = require('../services/email');
var JWT_SECRET = process.env.JWT_SECRET || 'ledgrai-secret-2026';

function authMiddleware(req, res, next) {
  var token = null;
  if (req.headers.authorization) token = req.headers.authorization.split(' ')[1];
  if (!token && req.cookies) token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch(e) { return res.status(401).json({ error: 'Invalid token' }); }
}

router.post('/signup', async function(req, res) {
  try {
    var email = req.body.email;
    var password = req.body.password;
    var name = req.body.name;
    var business_name = req.body.business_name || '';
    if (!email || !password || !name) return res.status(400).json({ error: 'All fields required' });
    var existing = db.prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase());
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    var id = uuid.v4();
    var hash = await bcrypt.hash(password, 10);
    db.prepare('INSERT INTO users(id,email,password,name,business_name) VALUES(?,?,?,?,?)').run(id, email.toLowerCase(), hash, name, business_name);
    var token = jwt.sign({ id: id, email: email.toLowerCase(), name: name, plan: 'free' }, JWT_SECRET, { expiresIn: '30d' });
    try { await emailService.sendWelcome(email, name); } catch(e) { console.log('Welcome email skip'); }
    res.json({ token: token, user: { id: id, email: email.toLowerCase(), name: name, plan: 'free', business_name: business_name } });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.post('/login', async function(req, res) {
  try {
    var email = req.body.email;
    var password = req.body.password;
    var user = db.prepare('SELECT * FROM users WHERE email=?').get(email ? email.toLowerCase() : '');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    var valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    var token = jwt.sign({ id: user.id, email: user.email, name: user.name, plan: user.plan }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token: token, user: { id: user.id, email: user.email, name: user.name, plan: user.plan, business_name: user.business_name } });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.get('/me', authMiddleware, function(req, res) {
  var user = db.prepare('SELECT id,email,name,business_name,plan,created_at FROM users WHERE id=?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: user });
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;
