require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// Route files
const authRoutes = require('./routes/authRoutes');
const generateRoutes = require('./routes/generateRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
app.enable('trust proxy');

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/downloads', express.static(path.join(__dirname, 'public')));

// Mount Routes
app.use('/api/auth', authRoutes); // Login is at /api/auth/login
app.use('/api/generate-ppt', generateRoutes); // Generator is at /api/generate-ppt

// Root Route (Health Check)
app.get('/', (req, res) => {
    res.send('API is Running...');
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});