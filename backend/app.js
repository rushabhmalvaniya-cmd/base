const express = require('express');
<<<<<<< HEAD
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config();

const itemRoutes = require('./routes/itemRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Database Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch((err) => {
    console.error('❌ Custom DB Error: Could not connect to MongoDB database.');
    console.error('Reason:', err.message);
  });

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev')); 

// Base Route
app.get('/', (req, res) => {
  res.send('API is running...');
});

// Mount routes
app.use('/api/items', itemRoutes);
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
=======
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const healthRoutes = require('./routes/healthRoutes');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
>>>>>>> 769a184 (base layer for backend & frontend)
