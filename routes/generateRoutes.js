const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const PptxGenJS = require('pptxgenjs');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Presentation = require('../models/Presentation');
const authenticateToken = require('../middleware/authMiddleware');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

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
`;

// Apply Middleware to all routes in this file
router.use(authenticateToken);

router.post('/', async (req, res) => {
    try {
        const { userText } = req.body;
        const requestingUser = req.user; 

        if (!userText) {
            return res.status(400).json({ error: "No text provided" });
        }

        console.log(`[GEN] 1. Request from ${requestingUser.username}: Sending to Gemini...`);
        
        // 1. AI Generation
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash-lite", 
            systemInstruction: SYSTEM_PROMPT 
        });

        const result = await model.generateContent(userText);
        const responseText = result.response.text();
        const cleanedJson = responseText.replace(/```json|```/g, '').trim();
        
        let pptData;
        try {
            pptData = JSON.parse(cleanedJson);
        } catch (e) {
            console.error("[GEN] JSON Parse Error:", responseText);
            return res.status(500).json({ error: "AI failed to generate valid JSON" });
        }

        // 2. PPTX Generation
        console.log("[GEN] 2. Generating PPTX file...");
        const pres = new PptxGenJS();
        pres.title = pptData.title;
        pres.author = requestingUser.username;

        pptData.slides.forEach((slideData) => {
            let slide = pres.addSlide();
            if (slideData.layout === 'TITLE') {
                slide.background = { color: "F1F1F1" };
                slide.addText(slideData.title, { x: 0, y: "40%", w: "100%", align: "center", fontSize: 44, bold: true, color: "363636" });
            } else {
                slide.addText(slideData.title, { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, bold: true, color: "003366" });
                const bullets = slideData.content.map(txt => ({ text: txt, options: { fontSize: 18, breakLine: true } }));
                slide.addText(bullets, { x: 0.5, y: 1.5, w: "90%", h: 5, bullet: true, color: "363636" });
            }
            if (slideData.speaker_notes) slide.addNotes(slideData.speaker_notes);
        });

        const publicDir = path.join(__dirname, '../public');
        if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir);

        const fileName = `presentation_${Date.now()}.pptx`;
        const filePath = path.join(publicDir, fileName);

        await pres.writeFile({ fileName: filePath });
        console.log(`[GEN] 3. File saved at ${filePath}`);

        // 3. Save to MongoDB
        console.log("[GEN] 4. Saving record to MongoDB...");
        const newPresentation = await Presentation.create({
            user: requestingUser.id, // Linked from the JWT token
            title: pptData.title,
            promptUsed: userText,
            filePath: fileName,
            slideData: pptData
        });
        console.log(`[GEN] Database Record ID: ${newPresentation._id}`);

        const downloadUrl = `${req.protocol}://${req.get('host')}/downloads/${fileName}`;

        res.json({ 
            success: true, 
            message: "Presentation generated successfully", 
            downloadUrl: downloadUrl,
            presentationId: newPresentation._id,
            meta: pptData 
        });

    } catch (error) {
        console.error("[GEN] Server Error:", error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;