const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../../models/User');

// Google OAuth Configuration
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    console.error("[AUTH-GOOGLE] Missing required Google OAuth environment variables");
}

console.log("[AUTH-GOOGLE] Google OAuth configured with redirect URI:", GOOGLE_REDIRECT_URI);

// Login endpoint - Returns Google OAuth URL
router.post('/login', async (req, res) => {
    try {
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${GOOGLE_CLIENT_ID}` +
            `&redirect_uri=${encodeURIComponent(GOOGLE_REDIRECT_URI)}` +
            `&response_type=code` +
            `&scope=openid%20email%20profile`;

        console.log("[AUTH-GOOGLE] Generated Google OAuth URL");

        res.json({
            authUrl: authUrl
        });
    } catch (error) {
        console.error("[AUTH-GOOGLE] Server Error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// OAuth Callback endpoint
router.get('/google/callback', async (req, res) => {
    try {
        const { code } = req.query;

        console.log("[AUTH-GOOGLE] Query params:", req.query);

        if (!code) {
            return res.status(400).json({ error: "Missing authorization code" });
        }

        console.log("[AUTH-GOOGLE] Received OAuth callback with code:", code);
        console.log("[AUTH-GOOGLE] Using redirect URI:", GOOGLE_REDIRECT_URI);

        // Exchange code for access token
        const tokenResponse = await axios.post(
            'https://oauth2.googleapis.com/token',
            {
                client_id: GOOGLE_CLIENT_ID,
                client_secret: GOOGLE_CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: GOOGLE_REDIRECT_URI,
            },
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        // Fetch user data from Google API
        const userResponse = await axios.get(
            'https://openidconnect.googleapis.com/v1/userinfo',
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            }
        );

        const googleUser = userResponse.data;
        const { sub: googleId, name: username, email, picture: avatar } = googleUser;

        console.log("[AUTH-GOOGLE] Fetched Google user:", username);

        // Check if user exists, if not create them (Upsert)
        let user = await User.findOne({ login: 'Google', loginid: googleId });
        
        if (!user) {
            console.log("[AUTH-GOOGLE] New user detected, creating account...");
            user = await User.create({
                login: 'Google',
                loginid: googleId,
                username: username || email.split('@')[0],
                email: email,
                avatar: avatar || null,
                free_credits: 5,
                plan: 'free'
            });
            console.log("[AUTH-GOOGLE] User created:", user.username);
        } else {
            // Update info in case they changed avatar/name
            user.username = username || user.username;
            user.avatar = avatar || user.avatar;
            await user.save();
            console.log("[AUTH-GOOGLE] User updated:", user.username);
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

        console.log("[AUTH-GOOGLE] JWT token generated for user:", user.username);

        res.json({
            success: true,
            token: jwtToken,
            user: {
                id: user._id,
                username: user.username,
                discordId: user.discordId,
                email: user.email,
                avatar: user.avatar
            }
        });

        console.log("[AUTH-GOOGLE] OAuth callback successful for user:", user.username);

    } catch (error) {
        console.error("[AUTH-GOOGLE] OAuth Callback Error:", error.response?.data || error.message);
        console.error("[AUTH-GOOGLE] Full error:", error);
        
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
