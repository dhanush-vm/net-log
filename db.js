const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    ssl: {
        rejectUnauthorized: false, // Allow self-signed certs or Aiven CA if not in system store
    },
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Convert pool to promise-based for async/await usage similar to pg
const promisePool = pool.promise();

promisePool.getConnection()
    .then(connection => {
        console.log('MySQL Connected Successfully');
        connection.release();
    })
    .catch(err => {
        console.error('Error connecting to MySQL:', err);
    });

module.exports = promisePool;
