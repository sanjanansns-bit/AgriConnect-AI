-- ------------------------------------------------------------
-- Run this ONCE in MySQL Workbench (or the mysql command line)
-- while logged in as root. It creates:
--   1. an empty database for the project
--   2. a dedicated user so the app does not use root
-- Change the password, and put the same password in backend/.env
-- ------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS agriconnect_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'agriconnect_user'@'localhost' IDENTIFIED BY 'change_this_password';

GRANT ALL PRIVILEGES ON agriconnect_db.* TO 'agriconnect_user'@'localhost';

FLUSH PRIVILEGES;

-- Check it worked:
SHOW DATABASES LIKE 'agriconnect_db';
