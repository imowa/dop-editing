const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const config = require('./config');

const app = express();

// Middleware
// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session
app.use(session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false, // MUST be false for local HTTP
        sameSite: 'lax', // Required for Vite proxy
        maxAge: 1000 * 60 * 60 * 8 // 8 hours
    }
}));

// Static files
const { DATA_PATH } = config; // config is already required above

// Order matters — most specific paths first

// Consolidated Static files - Photos
app.use('/uploads/photos', express.static(
    path.join(DATA_PATH, 'photos'),
    {
        setHeaders: (res, filePath) => {
            if (filePath.includes('\\originals\\') || filePath.includes('/originals/')) {
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else if (filePath.includes('\\thumbs\\') || filePath.includes('/thumbs/')) {
                res.setHeader('Cache-Control', 'public, max-age=604800');
            } else {
                res.setHeader('Cache-Control', 'public, max-age=2592000');
            }
        }
    }
));

// Template originals
app.use('/uploads/templates/originals', express.static(
    path.join(DATA_PATH, 'templates', 'originals'),
    { maxAge: '365d', immutable: true }
));

// Template display versions
app.use('/uploads/templates', express.static(
    path.join(DATA_PATH, 'templates'),
    { maxAge: '30d' }
));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

const authRoutes = require('./routes/auth.routes');
const registersRoutes = require('./routes/registers.routes');
const templatesRoutes = require('./routes/templates.routes');
const photosRoutes = require('./routes/photos.routes');
const driveRoutes = require('./routes/drive.routes');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/registers', registersRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/photos', photosRoutes);
app.use('/api/drive', driveRoutes);

// Error Handler
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
