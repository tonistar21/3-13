const express = require('express');
const router = express.Router();

const productModel = require('../data/products');
const userModel = require('../data/users');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Токен не надано'
    });
  }

  const user = userModel.verifyToken(token);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Невірний токен'
    });
  }

  req.user = user;
  next();
};

router.get('/', (req, res) => {
  try {
    const result = productModel.getAll(req.query);

    res.json({
      success: true,
      count: result.products.length,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
      data: result.products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Помилка отримання продуктів',
      error: error.message
    });
  }
});

router.get('/:id', (req, res) => {
  const product = productModel.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Продукт не знайдено'
    });
  }

  res.json({
    success: true,
    data: product
  });
});

router.post('/', authenticateToken, (req, res) => {
  const { name, description, price, category, quantity } = req.body;

  if (!name || !description || !price || !category) {
    return res.status(400).json({
      success: false,
      message: 'Заповніть всі обовʼязкові поля'
    });
  }

  const newProduct = productModel.create({
    name,
    description,
    price: Number(price),
    category,
    quantity: quantity ? Number(quantity) : 0,
    inStock: quantity > 0,
    createdBy: req.user.id
  });

  res.status(201).json({
    success: true,
    message: 'Продукт створено',
    data: newProduct
  });
});

router.put('/:id', authenticateToken, (req, res) => {
  const product = productModel.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Продукт не знайдено'
    });
  }

  if (product.createdBy !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Недостатньо прав'
    });
  }

  const updatedProduct = productModel.update(req.params.id, req.body);

  res.json({
    success: true,
    message: 'Продукт оновлено',
    data: updatedProduct
  });
});

router.delete('/:id', authenticateToken, (req, res) => {
  const product = productModel.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Продукт не знайдено'
    });
  }

  if (product.createdBy !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Недостатньо прав'
    });
  }

  productModel.delete(req.params.id);

  res.json({
    success: true,
    message: 'Продукт видалено'
  });
});

router.get('/user/my-products', authenticateToken, (req, res) => {
  const products = productModel.getByUser(req.user.id);

  res.json({
    success: true,
    count: products.length,
    data: products
  });
});

module.exports = router;
