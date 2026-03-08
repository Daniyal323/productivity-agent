const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure .data directory exists (Glitch uses this folder for persistent storage)
const dataDir = path.resolve(__dirname, '.data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const dbPath = path.resolve(dataDir, 'agent.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to database', err);
    } else {
        console.log('Connected to SQLite database at', dbPath);
    }
});

function initDb() {
    db.serialize(() => {
        // Tasks Table
        db.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                priority TEXT DEFAULT 'medium',
                deadline TEXT,
                duration INTEGER DEFAULT 60,
                category TEXT DEFAULT 'work',
                status TEXT DEFAULT 'pending',
                createdAt TEXT
            )
        `);

        // Settings Table (Key-Value store)
        db.run(`
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        `);

        // Insert Default Settings if not exists
        const defaultSettings = [
            ['openaiKey', ''],
            ['workStart', '09:00'],
            ['workEnd', '18:00']
        ];
        
        const insertStmt = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
        defaultSettings.forEach(([k, v]) => insertStmt.run(k, v));
        insertStmt.finalize();
    });
}

initDb();

module.exports = db;
