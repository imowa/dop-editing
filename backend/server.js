require('dotenv').config();
const app = require('./app');
const { createStorageDirectories } = require('./services/storageService');
const seedDatabase = require('./db/seed');

const PORT = process.env.PORT || 3000;

// Initialize storage directories
createStorageDirectories();

// Seed database if needed
seedDatabase();

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
