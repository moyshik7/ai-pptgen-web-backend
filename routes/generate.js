const express = require("express")
const router = express.Router()
const { GoogleGenerativeAI } = require("@google/generative-ai")
const authenticateToken = require("../middleware/authMiddleware")
const User = require("../models/User")
const Presentation = require("../models/Presentation")

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const SYSTEM_PROMPT = `
Your name is Sayu. You are a Presentation Architect.
Convert the user's text into a structured PowerPoint JSON object.
Follow this EXACT schema. Return raw JSON only.

{
  "title": "Presentation Title",
  "imagequery": "A descriptive image query for image search", //Maximum 100 characters
  "slides": [
    {
      "layout": "TITLE", // TITLE or BODY
      "title": "Slide Title",
      "content": ["Data 1", "Data 2"], // Data can be bullet points or simple text paragraphs
      "type": "BULLETS", // BULLETS or PARAGRAPHS
      "speaker_notes": "Notes"
    }
  ]
}
Ensure the presentation has a clear title and each slide has appropriate titles and content.
For TITLE slides, only include the title field.
For BODY slides, populate content based on the type (BULLETS or PARAGRAPHS).
Keep the imagequery relevant to the overall presentation theme.
Generate a minimum of 10 slides and a maximum of 25 slides.
`

// Apply Middleware to all routes in this file
router.use(authenticateToken)

router.post("/", async (req, res) => {
    try {
        const { userText } = req.body
        const requestingUser = req.user

        if (!userText) {
            return res.status(400).json({ error: "No text provided" })
        }

        if (!requestingUser || !requestingUser.id) {
            return res.status(401).json({ error: "User not authenticated" })
        }

        const user = await User.findById(requestingUser.id)
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        // Check if user has enough credits
        const requiredCredits = 1
        const freeCredits = user.free_credits || 0
        const paidCredits = user.credits || 0

        // Determine which credits to use
        let useFreeCredits = false
        if (freeCredits >= requiredCredits) {
            useFreeCredits = true
        } else if (paidCredits >= requiredCredits) {
            useFreeCredits = false
        } else {
            return res.status(402).json({
                error: "Insufficient credits",
                currentFreeCredits: freeCredits,
                currentPaidCredits: paidCredits,
                requiredCredits: requiredCredits,
            })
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
            console.error("[GEMINI] JSON Parse Error:", responseText)
            return res
                .status(500)
                .json({ error: "AI failed to generate valid JSON" })
        }

        // Deduct credits after successful generation
        if (useFreeCredits) {
            user.free_credits -= requiredCredits
        } else {
            user.credits -= requiredCredits
        }
        await user.save()

        // Save to MongoDB with timestamp
        const newPresentation = await Presentation.create({
            user: requestingUser.id,
            title: pptData.title,
            promptUsed: userText,
            slideData: pptData,
            createdAt: new Date(),
        })

        res.json({
            success: true,
            message: "Slide JSON generated successfully from prompt",
            slideData: pptData,
            presentationId: newPresentation._id,
            remainingCredits: user.credits,
        })
    } catch (error) {
        console.error("[GENERATOR] Server Error:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router

/*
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
      content: [Array],
      type: 'PARAGRAPHS',
      speaker_notes: 'Define AI and its core capabilities.'
    },
    {
      layout: 'BODY',
      title: 'Key Concepts in AI',
      content: [Array],
      type: 'BULLETS',
      speaker_notes: 'Explain the fundamental branches and techniques within AI.'
    },
    {
      layout: 'BODY',
      title: 'Applications of AI',
      content: [Array],
      type: 'BULLETS',
      speaker_notes: 'Provide diverse examples of how AI is used across various industries.'
    },
    {
      layout: 'BODY',
      title: 'The Future of AI',
      content: [Array],
      type: 'PARAGRAPHS',
      speaker_notes: 'Discuss the trajectory of AI development and its broader implications.'
    }
  ]
}
*/
