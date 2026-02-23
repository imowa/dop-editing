const db = require('../db/database');

exports.validateRegister = (req, res) => {
    const { register_number } = req.body;

    if (!register_number) {
        return res.status(400).json({ valid: false, message: 'Register number required' });
    }

    try {
        const stmt = db.prepare('SELECT * FROM registers WHERE register_number = ? AND is_active = 1');
        const register = stmt.get(register_number);

        if (register) {
            res.json({
                valid: true,
                customerId: register.id,
                customerName: register.customer_name,
                registerNumber: register.register_number
            });
        } else {
            res.json({ valid: false, message: 'Register not found or inactive' });
        }
    } catch (error) {
        console.error('Register validation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.getAllRegisters = (req, res) => {
    try {
        const stmt = db.prepare('SELECT * FROM registers ORDER BY created_at DESC');
        const registers = stmt.all();
        res.json(registers);
    } catch (error) {
        console.error('Get registers error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.createRegister = (req, res) => {
    const { register_number, customer_name, session_date } = req.body;

    if (!register_number || !customer_name) {
        return res.status(400).json({ message: 'Register number and customer name are required' });
    }

    try {
        const stmt = db.prepare(`
            INSERT INTO registers (register_number, customer_name, session_date)
            VALUES (?, ?, ?)
        `);
        const info = stmt.run(register_number, customer_name, session_date || new Date().toISOString().split('T')[0]);
        res.status(201).json({ id: info.lastInsertRowid, message: 'Register created' });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ message: 'Register number already exists' });
        }
        console.error('Create register error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.updateRegister = (req, res) => {
    const { id } = req.params;
    const { customer_name, session_date, is_active } = req.body;

    try {
        const stmt = db.prepare(`
            UPDATE registers 
            SET customer_name = COALESCE(?, customer_name), 
                session_date = COALESCE(?, session_date),
                is_active = COALESCE(?, is_active)
            WHERE id = ?
        `);
        const info = stmt.run(customer_name, session_date, is_active, id);

        if (info.changes === 0) {
            return res.status(404).json({ message: 'Register not found' });
        }

        res.json({ message: 'Register updated' });
    } catch (error) {
        console.error('Update register error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.deleteRegister = (req, res) => {
    const { id } = req.params;

    try {
        // Soft delete
        const stmt = db.prepare('UPDATE registers SET is_active = 0 WHERE id = ?');
        const info = stmt.run(id);

        if (info.changes === 0) {
            return res.status(404).json({ message: 'Register not found' });
        }

        res.json({ message: 'Register deactivated' });
    } catch (error) {
        console.error('Delete register error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
