const express = require("express")
const router = express.Router()
const authenticateToken = require("../middleware/authMiddleware")
const User = require("../models/User")
const Presentation = require("../models/Presentation")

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
                free_credits: user.free_credits,
                validity: user.validity,
                createdAt: user.createdAt,
            },
        })
    } catch (error) {
        console.error("[USER] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

// Get user's presentation history
router.get("/history", async (req, res) => {
    try {
        const requestingUser = req.user

        // Check if user is authenticated
        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        // Verify user exists in database first
        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        // Parse and validate limit query parameter
        let limit = parseInt(req.query.limit) || 10

        // Enforce limit constraints
        if (limit < 1) {
            limit = 1
        } else if (limit > 20) {
            limit = 20
        }

        // Fetch presentations for the user only
        const presentations = await Presentation.find({ user: requestingUser.id })
            .sort({ createdAt: -1 })
            .limit(limit)

        res.json({
            success: true,
            limit: limit,
            totalCount: presentations.length,
            presentations: presentations.map((pres) => ({
                id: pres._id,
                title: pres.title,
                promptUsed: pres.promptUsed,
                filePath: pres.filePath,
                createdAt: pres.createdAt,
                slideData: pres.slideData,
            })),
        })
    } catch (error) {
        console.error("[USER HISTORY] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
