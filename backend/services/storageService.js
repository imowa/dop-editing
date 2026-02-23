const fs = require('fs');
const path = require('path');
const config = require('../config');

const createStorageDirectories = () => {
    const dataPath = config.dataPath;
    const photosPath = path.join(dataPath, 'photos');
    const templatesPath = path.join(dataPath, 'templates');
    const dbPath = path.join(dataPath, 'db');

    [dataPath, photosPath, templatesPath, dbPath].forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`Created directory: ${dir}`);
        }
    });
};

module.exports = { createStorageDirectories };
