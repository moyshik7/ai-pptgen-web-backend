// Deprecated: Use routes/auth/discordAuthRoutes.js instead
//Keep this until v2.3 Drops

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');

// Discord OAuth Configuration
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const DISCORD_REDIRECT_URI = process.env.DISCORD_REDIRECT_URI;

if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET || !DISCORD_REDIRECT_URI) {
    console.error("[AUTH] Missing required Discord OAuth environment variables");
}

console.log("[AUTH] Discord OAuth configured with redirect URI:", DISCORD_REDIRECT_URI);

// Login endpoint - Returns OAuth URL
router.post('/login', async (req, res) => {
    try {
        const authUrl = `https://discord.com/api/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&redirect_uri=${encodeURIComponent(DISCORD_REDIRECT_URI)}&response_type=code&scope=identify%20email`;

        console.log("[AUTH] Generated Discord OAuth URL");

        res.json({
            authUrl: authUrl
        });
    } catch (error) {
        console.error("[AUTH] Server Error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// OAuth Callback endpoint
router.get('/callback', async (req, res) => {
    try {
        const { code } = req.query;

        console.log("[AUTH] Query params:", req.query)

        if (!code) {
            return res.status(400).json({ error: "Missing authorization code" });
        }

        console.log("[AUTH] Received OAuth callback with code:", code);
        console.log("[AUTH] Using redirect URI:", DISCORD_REDIRECT_URI);

        // Exchange code for access token
        const tokenResponse = await axios.post(
            'https://discord.com/api/oauth2/token',
            {
                client_id: DISCORD_CLIENT_ID,
                client_secret: DISCORD_CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: DISCORD_REDIRECT_URI,
            },
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        // Fetch user data from Discord API
        const userResponse = await axios.get(
            'https://discord.com/api/users/@me',
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            }
        );

        const discordUser = userResponse.data;
        const { id: discordId, username, email, avatar } = discordUser;

        console.log("[AUTH] Fetched Discord user:", username);

        // Check if user exists, if not create them (Upsert)
        let user = await User.findOne({ login: 'Discord', loginid: discordId });
        
        if (!user) {
            console.log("[AUTH] New user detected, creating account...");
            user = await User.create({
                login: 'Discord',
                loginid: discordId,
                discordId: discordId,
                username: username,
                email: email,
                avatar: avatar ? `https://cdn.discordapp.com/avatars/${discordId}/${avatar}.png` : null,
                free_credits: 5,
                plan: 'free'
            });
            console.log("[AUTH] User created:", user.username);
        } else {
            // Update info in case they changed avatar/email
            user.username = username;
            user.email = email;
            user.avatar = avatar ? `https://cdn.discordapp.com/avatars/${discordId}/${avatar}.png` : null;
            await user.save();
            console.log("[AUTH] User updated:", user.username);
        }

        // Generate JWT Token
        const jwtToken = jwt.sign(
            { 
                id: user._id, 
                discordId: user.discordId, 
                username: user.username 
            }, 
            process.env.JWT_SECRET, 
            { expiresIn: '24h' }
        );

        console.log("[AUTH] JWT token generated for user:", user.username);

        res.json({
            success: true,
            token: jwtToken,
            user: {
                id: user._id,
                username: user.username,
                discordId: user.discordId,
                avatar: user.avatar
            }
        });

        console.log("[AUTH] OAuth callback successful for user:", user.username);

    } catch (error) {
        console.error("[AUTH] OAuth Callback Error:", error.response?.data || error.message);
        console.error("[AUTH] Full error:", error);
        
        // More specific error handling
        if (error.response?.data?.error === 'invalid_grant') {
            return res.status(400).json({ 
                error: "Invalid or expired authorization code. Please try logging in again.",
                details: "The code has either expired (valid for 10 minutes) or was already used."
            });
        }
        
        res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;