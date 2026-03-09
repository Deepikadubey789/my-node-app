const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, (req, res) => {
  db.query('SELECT * FROM users', (err, results) => {
    if (err) return res.send('Error fetching users');
    res.render('users', { users: results, user: req.session.user });
  });
});

router.get('/add', authMiddleware, (req, res) => {
  res.render('users-form', { user: req.session.user, editUser: null, error: null });
});

router.post('/add', authMiddleware, async (req, res) => {
  const { name, email, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name, email, hashed], (err) => {
      if (err) return res.render('users-form', { editUser: null, error: 'Email already exists!', user: req.session.user });
      res.redirect('/users');
    });
});

router.get('/edit/:id', authMiddleware, (req, res) => {
  db.query('SELECT * FROM users WHERE id = ?', [req.params.id], (err, results) => {
    if (results.length === 0) return res.redirect('/users');
    res.render('users-form', { editUser: results[0], error: null, user: req.session.user });
  });
});

router.post('/edit/:id', authMiddleware, async (req, res) => {
  const { name, email, password } = req.body;
  if (password) {
    const hashed = await bcrypt.hash(password, 10);
    db.query('UPDATE users SET name=?, email=?, password=? WHERE id=?',
      [name, email, hashed, req.params.id], () => res.redirect('/users'));
  } else {
    db.query('UPDATE users SET name=?, email=? WHERE id=?',
      [name, email, req.params.id], () => res.redirect('/users'));
  }
});

router.get('/delete/:id', authMiddleware, (req, res) => {
  db.query('DELETE FROM users WHERE id = ?', [req.params.id], () => {
    res.redirect('/users');
  });
});

module.exports = router;