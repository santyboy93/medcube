-- Run this in MySQL Workbench or CLI before starting the backend
-- mysql -u root -p < create_db.sql

CREATE DATABASE IF NOT EXISTS medcube_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Verify
SHOW DATABASES LIKE 'medcube_db';
