import express from 'express';
import pkg from 'jsonwebtoken';
const { sign: jwtSign, verify: jwtVerify } = pkg;

import dotenv from 'dotenv';
dotenv.config();

const app = express();
const port = 3000;

const SECRET_KEY = process.env.SECRET_KEY;

app.use(express.json());

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'chenpan' && password === 'ilovecsc309') {
    const payload = { id: 1, username: username, "roles": ["instructor", "phd-student"] };
    const token = jwtSign(payload, SECRET_KEY, { expiresIn: '1h' });
    res.json({ accessToken: token });
  } else {
    res.status(401).send('Username or password incorrect');
  }
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {
    return res.sendStatus(401);
  }

  jwtVerify(token, SECRET_KEY, (err, userData) => {
    if (err) {
      return res.sendStatus(403);
    }
    console.log(userData)
    req.user = userData;
    next();
  });
}

app.get('/profile', authenticateToken, (req, res) => {
  res.json({
    message: `🎉 Welcome, ${req.user.username}! You are seeing protected information.`
  });
});

app.listen(port, () => {
  console.log(`JWT example server running at http://localhost:${port}`);
});
