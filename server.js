require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
//const generateRoutes = require('./routes/generateRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
app.enable('trust proxy');

connectDB();


app.use(cors());
app.use(bodyParser.json());
app.use('/downloads', express.static(path.join(__dirname, 'public')));


app.use('/api/auth', authRoutes); // Deprecated: Use /api/auth/discord instead
app.use('/api/auth/google', require('./routes/auth/google'));
app.use('/api/auth/discord', require('./routes/auth/discord'));
app.use('/api/user', userRoutes);
app.use("/api/generate", require("./routes/geminiRoutes"))

// Root Route (Health Check)
app.get('/', (req, res) => {
    res.send('API is Running...');
});



// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});