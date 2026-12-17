const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getJwtSecret, readStore, updateStore } = require('../store');

const router = express.Router();

router.post('/register', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    return res.status(400).json({ message: 'Enter a name, valid email, and password with at least 6 characters.' });
  }

  try {
    const [passwordHash, secret] = await Promise.all([
      bcrypt.hash(password, 10),
      getJwtSecret(),
    ]);
    const result = await updateStore((data) => {
      if (data.users.some((user) => user.email === email)) return { duplicate: true };
      const user = {
        _id: crypto.randomUUID(),
        name,
        email,
        password: passwordHash,
        role: 'citizen',
        createdAt: new Date().toISOString(),
      };
      data.users.push(user);
      return { user };
    });

    if (result.duplicate) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = result.user;
    const token = jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn: '7d' });
    return res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Registration failed:', error);
    return res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const [data, secret] = await Promise.all([readStore(), getJwtSecret()]);
    const user = data.users.find((candidate) => candidate.email === email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn: '7d' });
    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ message: 'Login failed. Please try again.' });
  }
});

module.exports = router;