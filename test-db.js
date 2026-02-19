const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
    console.log('Attempting to connect to database...');
    console.log(`Host: ${process.env.DB_HOST}`);
    console.log(`User: ${process.env.DB_USER}`);
    console.log(`Database: ${process.env.DB_NAME}`);
    console.log(`Port: ${process.env.DB_PORT}`);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT,
            ssl: { rejectUnauthorized: false }
        });

        console.log('Successfully connected to MySQL!');
        const [rows] = await connection.execute('SELECT NOW() as now');
        console.log('Database time:', rows[0].now);

        await connection.end();
    } catch (err) {
        console.error('Connection failed:', err);
    }
}

testConnection();
