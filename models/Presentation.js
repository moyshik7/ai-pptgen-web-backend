const mongoose = require('mongoose');

const PresentationSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    title: { type: String, required: true },
    promptUsed: { type: String },
    filePath: { type: String },
    slideData: { type: Object },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Presentation', PresentationSchema);