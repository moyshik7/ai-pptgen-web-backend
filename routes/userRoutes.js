const express = require("express")
const router = express.Router()
const authenticateToken = require("../middleware/authMiddleware")
const User = require("../models/User")

// Apply Middleware to all routes in this file
router.use(authenticateToken)

// Get current user's data
router.get("/", async (req, res) => {
    try {
        const requestingUser = req.user

        // Check if user is authenticated
        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        // Fetch user from database
        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        // Return user data
        res.json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                discordId: user.discordId,
                email: user.email,
                avatar: user.avatar,
                plan: user.plan,
                credits: user.credits,
                validity: user.validity,
                createdAt: user.createdAt,
            },
        })
    } catch (error) {
        console.error("[USER] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
