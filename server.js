const express = require('express');
const cors = require('cors');
const db = require('./database');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
// Serve static frontend files
app.use(express.static(path.join(__dirname, '/')));

// --- Tasks API ---
app.get('/api/tasks', (req, res) => {
    db.all('SELECT * FROM tasks', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/tasks', (req, res) => {
    const { id, title, priority, deadline, duration, category, status, createdAt } = req.body;
    db.run(
        `INSERT INTO tasks (id, title, priority, deadline, duration, category, status, createdAt) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, title, priority, deadline, duration, category, status, createdAt],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ id });
        }
    );
});

app.put('/api/tasks/:id', (req, res) => {
    const updates = req.body;
    const updateFields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(req.params.id);

    db.run(`UPDATE tasks SET ${updateFields} WHERE id = ?`, values, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ updated: this.changes });
    });
});

app.delete('/api/tasks/:id', (req, res) => {
    db.run('DELETE FROM tasks WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

// --- Settings API ---
app.get('/api/settings', (req, res) => {
    db.all('SELECT * FROM settings', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        const settings = {};
        rows.forEach(r => settings[r.key] = r.value);
        res.json(settings);
    });
});

app.put('/api/settings', (req, res) => {
    const settings = req.body;
    db.serialize(() => {
        const stmt = db.prepare('UPDATE settings SET value = ? WHERE key = ?');
        Object.entries(settings).forEach(([k, v]) => {
            stmt.run(v, k);
        });
        stmt.finalize((err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ status: 'updated' });
        });
    });
});

// Catch-all route to serve the SPA
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cloud Server running on port ${PORT}`);
    console.log(`Access locally: http://localhost:${PORT}`);
});
