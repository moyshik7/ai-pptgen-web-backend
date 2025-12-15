const express = require("express")
const router = express.Router()
const authenticateToken = require("../../../middleware/authMiddleware")
const User = require("../../../models/User")
const Presentation = require("../../../models/Presentation")

router.use(authenticateToken)

//Get slide by id
router.get("/:id", async (req, res) => {
    try {
        const requestingUser = req.user
        const slideId = req.params.id

        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        const presentation = await Presentation.findOne({ _id: slideId, user: requestingUser.id })
        if (!presentation) {
            return res.status(404).json({ error: "Presentation not found" })
        }

        res.json({
            success: true,
            presentation: {
                id: presentation._id,
                title: presentation.title,
                promptUsed: presentation.promptUsed,
                filePath: presentation.filePath,
                createdAt: presentation.createdAt,
                slideData: presentation.slideData,
            },
        })
    } catch (error) {
        console.error("[USER SLIDE] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

router.get("/history", async (req, res) => {
    try {
        const requestingUser = req.user

        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        let limit = parseInt(req.query.limit) || 10

        if (limit < 1) {
            limit = 1
        } else if (limit > 20) {
            limit = 20
        }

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

module.exports = router;
