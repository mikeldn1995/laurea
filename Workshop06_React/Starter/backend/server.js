const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const postsRouter = require('./routes/posts');

const app = express();
const PORT = process.env.PORT || 3000;
let databaseConnection;

async function connectToDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Create a .env file in backend/.');
  }

  databaseConnection ??= mongoose.connect(process.env.MONGODB_URI, { dbName: 'blog' })
    .then(() => console.log('Connected to MongoDB'))
    .catch(error => {
      databaseConnection = undefined;
      throw new Error(`MongoDB connection error (${error.name}). Check MONGODB_URI and database access.`);
    });
  return databaseConnection;
}

app.use(express.json());
app.use('/api/posts', (req, res, next) => {
  connectToDatabase().then(() => next(), error => {
    console.error(error.message);
    next(error);
  });
}, postsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  res.status(500).json({ error: 'Server error' });
});

if (require.main === module) {
  connectToDatabase().then(() => {
    app.listen(PORT, '127.0.0.1', () => {
      console.log(`API is running on http://localhost:${PORT}/api/posts`);
    });
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
