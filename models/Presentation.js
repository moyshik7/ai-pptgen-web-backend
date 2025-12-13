const mongoose = require('mongoose');

const PresentationSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    title: { type: String, required: true },
    promptUsed: { type: String }, // To remember what user asked
    filePath: { type: String },   // Where the file is saved locally
    slideData: { type: Object },  // Store the raw JSON from AI
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Presentation', PresentationSchema);