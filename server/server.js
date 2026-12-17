require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const uploadsDirectory = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDirectory, { recursive: true });
app.use('/uploads', express.static(uploadsDirectory));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/issues', require('./routes/issues'));
app.use('/api/stats', require('./routes/stats'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const clientBuildDirectory = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientBuildDirectory)) {
  app.use(express.static(clientBuildDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (req, res) => {
    res.sendFile(path.join(clientBuildDirectory, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('Request failed:', err);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port} with local persistent storage`));