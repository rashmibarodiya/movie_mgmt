import mysql from "mysql2";
import dotenv from "dotenv";
dotenv.config();

const { DB_HOST, DB_USER, DB_PASS } = process.env;

// Create connection
const db = mysql.createConnection({
  host: DB_HOST || "localhost",
  user: DB_USER || "root",
  password: DB_PASS || "",
  multipleStatements: true, // allows running several queries at once
});

// Connect to MySQL server
db.connect((err) => {
  if (err) {
    console.error("❌ MySQL connection failed:", err);
    return;
  }
  console.log("✅ Connected to MySQL server.");

  // Create database and tables if not exists
  const setupSQL = `
    CREATE DATABASE IF NOT EXISTS movie_db;
    USE movie_db;
    CREATE TABLE IF NOT EXISTS movies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      genre VARCHAR(100),
      release_year INT,
      rating DECIMAL(2,1)
    );
    CREATE TABLE IF NOT EXISTS casts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      actor_name VARCHAR(255) NOT NULL
    );
    CREATE TABLE IF NOT EXISTS movie_cast (
      movie_id INT,
      cast_id INT,
      FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
      FOREIGN KEY (cast_id) REFERENCES casts(id) ON DELETE CASCADE
    );
  `;

  db.query(setupSQL, (err) => {
    if (err) console.error("❌ Setup failed:", err);
    else console.log("🎬 Database and tables ready.");
  });
});

export default db;
