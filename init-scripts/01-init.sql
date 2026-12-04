-- ClearPot PostgreSQL Initialization Script
-- This runs automatically when the PostgreSQL container starts for the first time

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set timezone
SET timezone = 'Africa/Lusaka';

-- The actual tables will be created by the application migrations
-- This file ensures the database is ready with proper settings