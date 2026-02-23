const db = require('./database');
const bcrypt = require('bcrypt');

const seedDatabase = () => {
    const stmt = db.prepare('SELECT count(*) as count FROM admin_users');
    const result = stmt.get();

    if (result.count === 0) {
        const passwordHash = bcrypt.hashSync('admin123', 10);
        const insert = db.prepare('INSERT INTO admin_users (username, password) VALUES (?, ?)');
        insert.run('admin', passwordHash);
        console.log('Default admin user created.');
    }
};

module.exports = seedDatabase;
