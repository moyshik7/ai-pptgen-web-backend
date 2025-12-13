const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; 

    if (!token) {
        console.warn(`[AUTH] Access denied. No token provided from IP: ${req.ip}`);
        return res.status(401).json({ error: "Access denied. No token provided." });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            console.error(`[AUTH] Token verification failed: ${err.message}`);
            return res.status(403).json({ error: "Invalid or expired token." });
        }
        req.user = user; 
        next(); 
    });
};

module.exports = authenticateToken;