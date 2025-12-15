const express = require("express")
const router = express.Router()
const authenticateToken = require("../../middleware/authMiddleware")
const User = require("../../models/User")

router.use(authenticateToken)

// Get current user's data
router.get("/", async (req, res) => {
    try {
        const requestingUser = req.user

        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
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

module.exports = router;
