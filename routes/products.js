const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, (req, res) => {
  db.query('SELECT * FROM products', (err, results) => {
    res.render('products', { products: results, user: req.session.user });
  });
});

router.get('/add', authMiddleware, (req, res) => {
  res.render('products-form', { editProduct: null, error: null, user: req.session.user });
});

router.post('/add', authMiddleware, (req, res) => {
  const { name, description, price } = req.body;
  db.query('INSERT INTO products (name, description, price) VALUES (?, ?, ?)',
    [name, description, price], () => res.redirect('/products'));
});

router.get('/edit/:id', authMiddleware, (req, res) => {
  db.query('SELECT * FROM products WHERE id = ?', [req.params.id], (err, results) => {
    res.render('products-form', { editProduct: results[0], error: null, user: req.session.user });
  });
});

router.post('/edit/:id', authMiddleware, (req, res) => {
  const { name, description, price } = req.body;
  db.query('UPDATE products SET name=?, description=?, price=? WHERE id=?',
    [name, description, price, req.params.id], () => res.redirect('/products'));
});

router.get('/delete/:id', authMiddleware, (req, res) => {
  db.query('DELETE FROM products WHERE id = ?', [req.params.id], () => {
    res.redirect('/products');
  });
});

router.get('/api/products', (req, res) => {
  db.query('SELECT * FROM products', (err, results) => {
    if (err) return res.status(500).json({ error: 'Server error' });
    res.json(results);
  });
});

router.get('/cart/add/:id', authMiddleware,(req, res) => {
const productId= parseInt(req.params.id);
if(!req.session.cart)req.session.cart=[];
const existing = req.session.cart.find(item => item.id === productId);
if(existing){
  existing.quantity +=1;
  return res.direct('/products');
}
db.query('SELECT * FROM cart WHERE user_id = ? AND product_id = ?',[userId, productId],(err,results)=> {
  if(results.length>0){
    req.session.cart.push({
      id: productId,
      name: result[0].name,
      price: result[0].price,
      quantity: 1
    });
  }
  res.redirect('/products');
});
});

router.get('/api/products/:id', (req, res) => {
  db.query('SELECT * FROM products WHERE id = ?', [req.params.id], (err, results) => {
    if (results.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(results[0]);
  });
});

router.post('/api/products', (req, res) => {
  const { name, description, price } = req.body;
  db.query('INSERT INTO products (name, description, price) VALUES (?, ?, ?)',
    [name, description, price], (err, result) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      res.status(201).json({ message: 'Product added', id: result.insertId });
    });
});

router.put('/api/products/:id', (req, res) => {
  const { name, description, price } = req.body;
  db.query('UPDATE products SET name=?, description=?, price=? WHERE id=?',
    [name, description, price, req.params.id], (err) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      res.json({ message: 'Product updated' });
    });
});

router.delete('/api/products/:id', (req, res) => {
  db.query('DELETE FROM products WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Server error' });
    res.json({ message: 'Product deleted' });
  });
});

module.exports = router;