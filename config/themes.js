// config/themes.js
const path = require('path');

// Helper to get absolute path to public folder
const getThemePath = (themeName, fileName) => {
    return path.join(__dirname, '../public/themes', themeName, fileName);
};

module.exports = {
    // 1. MODERN THEME
    modern: {
        name: "Modern Clean",
        fontFace: "Century Gothic",
        titleColor: "363636",      // Dark Grey for titles
        bodyColor: "003366",       // Navy Blue for headers
        bulletColor: "4A4A4A",     // Soft Grey for text
        titleBg: (theme) => getThemePath(theme, 'title_bg.png'),
        bodyBg: (theme) => getThemePath(theme, 'body_bg.png'),
        align: "center"
    },

    vintage: {
        name: "Modern Clean",
        fontFace: "Century Gothic",
        titleColor: "363636",      // Dark Grey for titles
        bodyColor: "003366",       // Navy Blue for headers
        bulletColor: "4A4A4A",     // Soft Grey for text
        titleBg: (theme) => getThemePath(theme, 'title_bg.png'),
        bodyBg: (theme) => getThemePath(theme, 'body_bg.png'),
        align: "center"
    },


    medical: {
        name: "Modern Clean",
        fontFace: "Century Gothic",
        titleColor: "363636",      // Dark Grey for titles
        bodyColor: "003366",       // Navy Blue for headers
        bulletColor: "4A4A4A",     // Soft Grey for text
        titleBg: (theme) => getThemePath(theme, 'title_bg.png'),
        bodyBg: (theme) => getThemePath(theme, 'body_bg.png'),
        align: "center"
    },


    leaves: {
        name: "Modern Clean",
        fontFace: "Century Gothic",
        titleColor: "363636",      // Dark Grey for titles
        bodyColor: "003366",       // Navy Blue for headers
        bulletColor: "4A4A4A",     // Soft Grey for text
        titleBg: (theme) => getThemePath(theme, 'title_bg.png'),
        bodyBg: (theme) => getThemePath(theme, 'body_bg.png'),
        align: "center"
    },
    
    
    gradient: {
        name: "Modern Clean",
        fontFace: "Helvetica",
        titleColor: "363636",      // Dark Grey for titles
        bodyColor: "003366",       // Navy Blue for headers
        bulletColor: "4A4A4A",     // Soft Grey for text
        titleBg: (theme) => getThemePath(theme, 'title_bg.png'),
        bodyBg: (theme) => getThemePath(theme, 'body_bg.png'),
        align: "center"
    },
};