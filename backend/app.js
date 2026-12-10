const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config();

const itemRoutes = require('./routes/itemRoutes');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const cohortRoutes = require('./routes/cohortRoutes');
const projectRoutes = require('./routes/projectRoutes');
const publicPodRoutes = require('./routes/publicPodRoutes');
const { protect } = require('./middleware/auth');
const requireFeature = require('./middleware/requireFeature');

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
app.use('/api/public/pod-form', publicPodRoutes); // public: no login
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
// modules inside a cohort: add one line per module (submissions, marks, ...)
app.use('/api/cohorts/:cohortId/projects', protect, requireFeature('projects'), projectRoutes);
app.use('/api/cohorts', cohortRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/health', healthRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});