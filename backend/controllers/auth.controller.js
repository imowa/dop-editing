const bcrypt = require('bcrypt');
const db = require('../db/database');

exports.login = (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }

    try {
        const stmt = db.prepare('SELECT * FROM admin_users WHERE username = ?');
        const admin = stmt.get(username);

        if (!admin) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const passwordMatch = bcrypt.compareSync(password, admin.password);

        if (!passwordMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Set session
        req.session.adminId = admin.id;
        req.session.username = admin.username;

        res.json({ message: 'Login successful', admin: { id: admin.id, username: admin.username } });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ message: 'Could not log out' });
        }
        res.json({ message: 'Logout successful' });
    });
};

exports.getMe = (req, res) => {
    if (req.session && req.session.adminId) {
        res.json({ admin: { id: req.session.adminId, username: req.session.username } });
    } else {
        res.status(401).json({ message: 'Not authenticated' });
    }
};
