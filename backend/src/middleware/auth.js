// 'use strict'
const express = require('express');
const jwt = require('jsonwebtoken');
const {SystemService} = require('../services/system');


const app = express();
const port = 3000;

require('dotenv').config();
const SECRET_KEY = process.env.SECRET_KEY;

app.use(express.json());

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {
    req.auth = null;
    return next();
  }

  jwt.verify(token, SystemService.get("secret_key"), (err, userData) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    // console.log(userData)
    req.auth = userData;
    next();
  });
}

function requireRole(...roles) {
    return [
        authenticateToken,
        (req, res, next) => {
            if (!req.auth) {
                return res.status(401).json({ error: 'Authentication required'});
            }
            if (!roles.includes(req.auth.role.toLowerCase())) {
                return res.status(403).json({ error: 'Insufficient payload'}); 
            }
            next();
        }
    ]
}

module.exports = { authenticateToken, requireRole };