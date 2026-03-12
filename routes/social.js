var express = require('express');
var router = express.Router();
var uuid = require('uuid');
var database = require('../db/database');
var db = database.db;
var authModule = require('./auth');
var authMiddleware = authModule.authMiddleware;
var aiService = require('../services/ai');

router.post('/generate', authMiddleware, async function(req, res) {
  try {
    var platform = req.body.platform || 'instagram';
    var post = await aiService.generateSocialPost(platform);
    var id = uuid.v4();
    db.prepare('INSERT INTO social_posts(id,platform,content,hashtags) VALUES(?,?,?,?)').run(id, platform, post.content, post.hashtags);
    res.json({ id: id, platform: platform, content: post.content, hashtags: post.hashtags });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

router.get('/posts', authMiddleware, function(req, res) {
  var posts = db.prepare('SELECT * FROM social_posts ORDER BY created_at DESC LIMIT 50').all();
  res.json({ posts: posts });
});

router.delete('/posts/:id', authMiddleware, function(req, res) {
  db.prepare('DELETE FROM social_posts WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
