const express = require("express")
const router = express.Router()
const path = require("path")
const fs = require("fs")
const PptxGenJS = require("pptxgenjs")
const authenticateToken = require("../middleware/authMiddleware")
const THEMES = require("../config/themes")
const User = require("../models/User")

// Apply Middleware to all routes in this file
router.use(authenticateToken)

/*
Example slidedata
pptData Example Response:
{
  title: 'The World of Artificial Intelligence',
  imagequery: 'Abstract representation of artificial intelligence and neural networks',
  slides: [
    {
      layout: 'TITLE',
      title: 'The World of Artificial Intelligence',
      speaker_notes: 'Introduction to the presentation about Artificial Intelligence.'
    },
    {
      layout: 'BODY',
      title: 'What is Artificial Intelligence?',
      content: ["Demo 1", "Demo 2", "Demo 3"],
      type: 'PARAGRAPHS',
      speaker_notes: 'Define AI and its core capabilities.'
    },
    {
      layout: 'BODY',
      title: 'Key Concepts in AI',
      content: ["Demo 1", "Demo 2", "Demo 3"],
      type: 'BULLETS',
      speaker_notes: 'Explain the fundamental branches and techniques within AI.'
    },
    {
      layout: 'BODY',
      title: 'Applications of AI',
      content: ["Demo 1", "Demo 2", "Demo 3"],
      type: 'BULLETS',
      speaker_notes: 'Provide diverse examples of how AI is used across various industries.'
    },
    {
      layout: 'BODY',
      title: 'The Future of AI',
      content: ["Demo 1", "Demo 2", "Demo 3"],
      type: 'PARAGRAPHS',
      speaker_notes: 'Discuss the trajectory of AI development and its broader implications.'
    }
  ]
}
*/

router.post("/", async (req, res) => {
    try {
        const { slideData, theme = "modern", promptUsed } = req.body
        const requestingUser = req.user

        // Authentication check
        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        // Verify user exists in database
        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        const currentTheme = THEMES[theme] || THEMES["modern"]
        const selectedThemeName = THEMES[theme] ? theme : "modern"

        if (!slideData) {
            return res.status(400).json({ error: "No slide data provided" })
        }

        const pres = new PptxGenJS()
        pres.title = slideData.title
        pres.author = requestingUser.username

        // Modern color palette
        const colors = {
            primary: currentTheme.titleColor || "#2D3436",
            accent: currentTheme.accentColor || "#6C5CE7",
            text: currentTheme.bodyColor || "#2D3436",
            lightText: "#636E72",
            lightBg: "#F5F6FA",
            white: "#FFFFFF",
        }

        pres.defineSlideMaster({
            title: "MASTER_TITLE",
            background: { path: currentTheme.titleBg(selectedThemeName) },
        })

        pres.defineSlideMaster({
            title: "MASTER_BODY",
            background: { path: currentTheme.bodyBg(selectedThemeName) },
        })

        slideData.slides.forEach((slide) => {
            let pptSlide

            if (slide.layout === "TITLE") {
                pptSlide = pres.addSlide({ masterName: "MASTER_TITLE" })

                // Title slide styling
                pptSlide.addText(slide.title, {
                    x: 0.5,
                    y: "35%",
                    w: "90%",
                    align: currentTheme.align || "center",
                    fontSize: 54,
                    bold: true,
                    color: colors.primary,
                    fontFace: currentTheme.fontFace || "Segoe UI",
                })
            } else {
                pptSlide = pres.addSlide({ masterName: "MASTER_BODY" })

                // Title bar with accent underline
                pptSlide.addText(slide.title, {
                    x: 0.5,
                    y: 0.4,
                    w: "90%",
                    h: 0.7,
                    fontSize: 32,
                    bold: true,
                    color: colors.primary,
                    fontFace: currentTheme.fontFace || "Segoe UI",
                })

                // Accent line under title
                pptSlide.addShape(pres.ShapeType.rect, {
                    x: 0.5,
                    y: 1.15,
                    w: 0.6,
                    h: 0.05,
                    fill: { color: colors.accent },
                    line: { type: "none" },
                })

                // Content based on type
                if (slide.type === "PARAGRAPHS") {
                    // Paragraph format with better spacing
                    let yPosition = 1.5
                    const contentHeight = 4.5
                    const maxItems = 3
                    const itemsToShow = slide.content.slice(0, maxItems)

                    itemsToShow.forEach((paragraph, index) => {
                        const paragraphHeight = contentHeight / itemsToShow.length - 0.15

                        pptSlide.addText(paragraph, {
                            x: 0.7,
                            y: yPosition,
                            w: "88%",
                            h: paragraphHeight,
                            fontSize: 16,
                            color: colors.text,
                            fontFace: currentTheme.fontFace || "Segoe UI",
                            align: "left",
                            valign: "top",
                            wrap: true,
                            lineSpacing: 24,
                        })

                        yPosition += paragraphHeight + 0.15
                    })
                } else {
                    // Bullet format (default or type === "BULLETS")
                    const bulletPoints = slide.content.map((txt) => ({
                        text: txt,
                        options: {
                            fontSize: 18,
                            color: colors.text,
                            breakLine: true,
                        },
                    }))

                    pptSlide.addText(bulletPoints, {
                        x: 0.8,
                        y: 1.5,
                        w: "85%",
                        h: 4.8,
                        bullet: true,
                        color: colors.text,
                        fontFace: currentTheme.fontFace || "Segoe UI",
                        fontSize: 18,
                        align: "left",
                        valign: "top",
                        lineSpacing: 28,
                        wrap: true,
                    })
                }
            }

            if (slide.speaker_notes) {
                pptSlide.addNotes(slide.speaker_notes)
            }
        })

        const publicDir = path.join(__dirname, "../public")
        if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir)

        const fileName = `presentation_${Date.now()}.pptx`
        const filePath = path.join(publicDir, fileName)

        await pres.writeFile({ fileName: filePath })


        const downloadUrl = `${req.protocol}://${req.get(
            "host"
        )}/downloads/${fileName}`

        res.json({
            success: true,
            message: "Presentation generated successfully",
            downloadUrl: downloadUrl,
            presentationId: req.id || "none",
        })
    } catch (error) {
        console.error("[PPTX] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
