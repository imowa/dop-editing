const adminAuth = (req, res, next) => {
    if (req.session && req.session.adminId) {
        next();
    } else {
        res.status(401).json({ message: 'Unauthorized: Admin access required' });
    }
};

module.exports = adminAuth;
