const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const isAPI = (req) => req.headers['content-type'] === 'application/json';

router.get('/', (req, res) => res.redirect('/login'));
router.get('/login', (req, res) => res.render('login', { error: null }));
router.get('/register', (req, res) => res.render('register', { error: null }));
router.get('/forgot-password', (req, res) => {
  res.render('forgot-password', { error: null, success: null, step: 1, email: '' });
});
router.get('/dashboard', authMiddleware, (req, res) => {
  res.render('dashboard', { user: req.session.user });
});

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    if (isAPI(req)) return res.status(400).json({ error: 'All fields required' });
    return res.render('register', { error: 'All fields required' });
  }
  const hashed = await bcrypt.hash(password, 10);
  db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name, email, hashed], (err) => {
      if (err) {
        if (isAPI(req)) return res.status(400).json({ error: 'Email already exists!' });
        return res.render('register', { error: 'Email already exists!' });
      }
      if (isAPI(req)) return res.json({ message: 'User registered successfully!' });
      res.redirect('/login');
    });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
    if (err || !results || results.length === 0) {
      if (isAPI(req)) return res.status(400).json({ error: 'Invalid email or password!' });
      return res.render('login', { error: 'Invalid email or password!' });
    }
    const match = await bcrypt.compare(password, results[0].password);
    if (!match) {
      if (isAPI(req)) return res.status(400).json({ error: 'Invalid email or password!' });
      return res.render('login', { error: 'Invalid email or password!' });
    }
    req.session.user = results[0];
    if (isAPI(req)) return res.json({ message: 'Login successful!', user: { id: results[0].id, name: results[0].name, email: results[0].email } });
    res.redirect('/dashboard');
  });
});

router.post('/forgot-password', (req, res) => {
  const { email, otp, newPassword, step } = req.body;
  if (step === '1') {
    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
      if (err || !results || results.length === 0) {
        if (isAPI(req)) return res.status(400).json({ error: 'Email not found!' });
        return res.render('forgot-password', { error: 'Email not found!', success: null, step: 1, email: '' });
      }
      if (isAPI(req)) return res.json({ message: 'Email verified! Send OTP now', step: 2 });
      res.render('forgot-password', { error: null, success: null, step: 2, email });
    });
  } else if (step === '2') {
    if (otp !== '1111') {
      if (isAPI(req)) return res.status(400).json({ error: 'Invalid OTP!' });
      return res.render('forgot-password', { error: 'Invalid OTP!', success: null, step: 2, email });
    }
    if (isAPI(req)) return res.json({ message: 'OTP verified! Set new password', step: 3 });
    res.render('forgot-password', { error: null, success: null, step: 3, email });
  } else if (step === '3') {
    bcrypt.hash(newPassword, 10, (err, hashed) => {
      db.query('UPDATE users SET password = ? WHERE email = ?', [hashed, email], (err) => {
        if (isAPI(req)) return res.json({ message: 'Password reset successfully!' });
        res.render('forgot-password', { error: null, success: 'Password reset successfully!', step: 1, email: '' });
      });
    });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  if (isAPI(req)) return res.json({ message: 'Logged out successfully!' });
  res.redirect('/login');
});

module.exports = router;