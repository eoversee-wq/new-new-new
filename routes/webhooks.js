var express = require('express');
var router = express.Router();
var stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
var database = require('../db/database');
var db = database.db;

router.post('/stripe', async function(req, res) {
  var event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
  catch(e) { return res.status(400).send('Webhook Error'); }

  if (event.type === 'checkout.session.completed') {
    var s = event.data.object;
    var email = s.customer_email || (s.customer_details ? s.customer_details.email : null);
    if (email) db.prepare('UPDATE users SET plan=?,stripe_customer_id=?,stripe_subscription_id=? WHERE email=?').run((s.metadata ? s.metadata.plan : 'starter') || 'starter', s.customer, s.subscription, email);
  } else if (event.type === 'customer.subscription.deleted') {
    db.prepare("UPDATE users SET plan='free' WHERE stripe_subscription_id=?").run(event.data.object.id);
  }
  res.json({ received: true });
});

module.exports = router;
