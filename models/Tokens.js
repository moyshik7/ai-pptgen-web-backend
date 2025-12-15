const mongoose = require('mongoose');

//STores the unique API tokens for users
// Each token allows a user to make requests to the API
//And for non user API users
const UserTokenSchema = new mongoose.Schema({
    token: { type: String, required: true, unique: true },
    type: { type: String, enum: ['user', 'non-user'], default: 'user' },
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: function() { return this.type === 'user'; } 
    },
    createdAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date },
    requestCount: { type: Number, default: 0 }
});

module.exports = mongoose.model('Token', UserTokenSchema);