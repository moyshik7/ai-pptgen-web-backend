const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/login', async (req, res) => {
    try {
        const { discordId, username, email, avatar } = req.body;

        if (!discordId || !username) {
            return res.status(400).json({ error: "Missing Discord user data" });
        }

        // Check if user exists, if not create them (Upsert)
        let user = await User.findOne({ discordId });
        
        if (!user) {
            user = await User.create({
                discordId: discordId,
                username: username,
                email: email,
                avatar: avatar,
                credits: 5,
                plan: 'free'
            });
        } else {
            // Update info in case they changed avatar/email
            user.username = username;
            user.email = email;
            user.avatar = avatar;
            await user.save();
        }

        // Generate Token
        // We now store the MongoDB _id in the token, not just discordId
        const token = jwt.sign(
            { id: user._id, discordId: user.discordId, username: user.username }, 
            process.env.JWT_SECRET, 
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: "Login successful",
            token: token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar
            }
        });

    } catch (error) {
        console.error("[AUTH] Server Error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;