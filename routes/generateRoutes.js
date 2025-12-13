const express = require("express")
const router = express.Router()
const path = require("path")
const fs = require("fs")
const PptxGenJS = require("pptxgenjs")
const { GoogleGenerativeAI } = require("@google/generative-ai")
const Presentation = require("../models/Presentation")
const authenticateToken = require("../middleware/authMiddleware")
const THEMES = require("../config/themes")

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const SYSTEM_PROMPT = `
You are a Presentation Architect.
Convert the user's text into a structured PowerPoint JSON object.
Follow this EXACT schema. Return raw JSON only.

{
  "title": "Presentation Title",
  "slides": [
    {
      "layout": "TITLE", 
      "title": "Slide Title",
      "content": ["Bullet 1", "Bullet 2"],
      "speaker_notes": "Notes"
    }
  ]
}
- Keep slides concise.
`

// Apply Middleware to all routes in this file
router.use(authenticateToken)

router.post("/", async (req, res) => {
    try {
        const { userText, theme = "modern" } = req.body
        const requestingUser = req.user

        const currentTheme = THEMES[theme] || THEMES["modern"]
        const selectedThemeName = THEMES[theme] ? theme : "modern"

        if (!userText) {
            return res.status(400).json({ error: "No text provided" })
        }

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash-lite",
            systemInstruction: SYSTEM_PROMPT,
        })

        const result = await model.generateContent(userText)
        const responseText = result.response.text()
        const cleanedJson = responseText.replace(/```json|```/g, "").trim()

        let pptData
        try {
            pptData = JSON.parse(cleanedJson)
        } catch (e) {
            console.error("[GEN] JSON Parse Error:", responseText)
            return res
                .status(500)
                .json({ error: "AI failed to generate valid JSON" })
        }

        const pres = new PptxGenJS()
        pres.title = pptData.title
        pres.author = requestingUser.username

        pres.defineSlideMaster({
            title: "MASTER_TITLE",
            background: { path: currentTheme.titleBg(selectedThemeName) },
        })

        pres.defineSlideMaster({
            title: "MASTER_BODY",
            background: { path: currentTheme.bodyBg(selectedThemeName) },
        })

        pptData.slides.forEach((slideData) => {
            let slide

            if (slideData.layout === "TITLE") {
                slide = pres.addSlide({ masterName: "MASTER_TITLE" })

                // Use variables from currentTheme
                slide.addText(slideData.title, {
                    x: 0.5,
                    y: "40%",
                    w: "90%",
                    align: currentTheme.align, // Dynamic Alignment
                    fontSize: 44,
                    bold: true,
                    color: currentTheme.titleColor, // Dynamic Color
                    fontFace: currentTheme.fontFace, // Dynamic Font
                })
            } else {
                slide = pres.addSlide({ masterName: "MASTER_BODY" })

                // Header
                slide.addText(slideData.title, {
                    x: 0.5,
                    y: 0.5,
                    w: "90%",
                    h: 0.6, // <--- CHANGED: Reduced height from 1 to 0.6 so the box is tighter
                    fontSize: 25,
                    bold: true,
                    color: currentTheme.bodyColor,
                    fontFace: currentTheme.fontFace,
                })
                // Bullets
                const bullets = slideData.content.map((txt) => ({
                    text: txt,
                    options: { fontSize: 18, breakLine: true },
                }))

                slide.addText(bullets, {
                    x: 0.5,
                    y: 1.1, // <--- CHANGED: Moved up from 1.5 to 1.1 (Close to the header)
                    w: "90%",
                    h: 5,
                    bullet: true,
                    color: currentTheme.bulletColor,
                    fontFace: currentTheme.fontFace,
                    lineSpacing: 30,
                })
            }

            if (slideData.speaker_notes) slide.addNotes(slideData.speaker_notes)
        })

        const publicDir = path.join(__dirname, "../public")
        if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir)

        const fileName = `presentation_${Date.now()}.pptx`
        const filePath = path.join(publicDir, fileName)

        await pres.writeFile({ fileName: filePath })

        // 3. Save to MongoDB
        console.log("[GEN] 4. Saving record to MongoDB...")
        const newPresentation = await Presentation.create({
            user: requestingUser.id, // Linked from the JWT token
            title: pptData.title,
            promptUsed: userText,
            filePath: fileName,
            slideData: pptData,
        })
        console.log(`[GEN] Database Record ID: ${newPresentation._id}`)

        const downloadUrl = `${req.protocol}://${req.get(
            "host"
        )}/downloads/${fileName}`

        res.json({
            success: true,
            message: "Presentation generated successfully",
            downloadUrl: downloadUrl, // This will now be https://your-app.herokuapp.com/...
            presentationId: newPresentation._id,
            meta: pptData,
        })
    } catch (error) {
        console.error("[GEN] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
