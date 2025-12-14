const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    discordId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    email: { type: String },
    avatar: { type: String },
    createdAt: { type: Date, default: Date.now },
    plan: { type: String, enum: ['free', 'pro', "ultra", "ons"], default: 'free' },
    validity: { type: Date },
    credits: { type: Number, default: 5 },
});

module.exports = mongoose.model('User', UserSchema);