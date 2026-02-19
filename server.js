const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const path = require('path');
const pool = require('./db');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Log all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

const publicPath = path.join(__dirname, 'public');
console.log('Serving static files from:', publicPath);
app.use(express.static(publicPath)); // Serve static files from public directory

// Create users table if not exists
// Create users table if not exists
const createTableQuery = `
    CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(150),
        email VARCHAR(150) UNIQUE NOT NULL,
        password TEXT NOT NULL
    );
`;

pool.query(createTableQuery)
    .then(() => console.log('Users table created or already exists.'))
    .catch(err => console.error('Error creating users table:', err));

// Routes

// Simple health check
app.get('/test', (req, res) => {
    res.send('Server is working!');
});

// Explicit routes for HTML files (optional since express.static handle them if index.html is default)
// But keeping for robustness as per user issue
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/signup.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// API Routes

// Register Route
app.post('/register', async (req, res) => {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
            [full_name, email, hashedPassword]
        );
        res.status(201).json({ message: 'User registered successfully', user: { id: result.insertId, full_name, email } });
    } catch (err) {
        console.error("Signup Error:", err);
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// Login Route
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        res.status(200).json({ message: 'Login successful', user: { id: user.id, full_name: user.full_name, email: user.email } });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ error: err.message });
    }
});
// Get All Users (For Testing)
app.get('/users', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, full_name, email FROM users');
        res.json(rows);
    } catch (err) {
        console.error("Fetch Users Error:", err);
        res.status(500).json({ error: err.message });
    }
});

// Catch-all for debugging 404s - MUST BE AT THE END
app.use((req, res) => {
    console.log(`[404] Resource not found: ${req.url}`);
    res.status(404).send('Resource not found');
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

