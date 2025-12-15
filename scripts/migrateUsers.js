require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

async function migrateUsers() {
    try {
        await connectDB();
        console.log("Connected to MongoDB");

        // Find all users
        const users = await User.find({});
        console.log(`Found ${users.length} users to migrate`);

        let migratedCount = 0;
        let skippedCount = 0;

        for (const user of users) {
            try {
                // Check if user already has login and loginid (already migrated)
                if (user.login && user.loginid) {
                    console.log(`✓ User ${user.username} already migrated`);
                    skippedCount++;
                    continue;
                }

                // If user has discordId, migrate them as Discord user
                if (user.discordId) {
                    user.login = 'Discord';
                    user.loginid = user.discordId;
                    
                    // Migrate credits to free_credits
                    if (user.credits !== undefined && user.credits !== null) {
                        user.free_credits = user.credits;
                    }
                    
                    await user.save();
                    console.log(`✓ Migrated user: ${user.username} (Discord)`);
                    migratedCount++;
                } else {
                    console.log(`⚠ Skipped user ${user.username} - no discordId found`);
                    skippedCount++;
                }
            } catch (error) {
                console.error(`✗ Error migrating user ${user.username}:`, error.message);
            }
        }

        console.log("\n=== Migration Summary ===");
        console.log(`Total users: ${users.length}`);
        console.log(`Migrated: ${migratedCount}`);
        console.log(`Skipped: ${skippedCount}`);
        console.log("Migration complete!");

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error("Migration failed:", error);
        process.exit(1);
    }
}

migrateUsers();
