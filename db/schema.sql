-- ============================================
-- ImmoDZ — Database Schema
-- ============================================

-- Users table (landlords / admins)
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  DEFAULT 'admin' CHECK (role IN ('admin', 'manager', 'viewer')),
    created_at    TIMESTAMPTZ  DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- Tenants table
CREATE TABLE IF NOT EXISTS tenants (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(255),
    phone         VARCHAR(30),
    id_number     VARCHAR(50),
    notes         TEXT,
    created_at    TIMESTAMPTZ  DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- Property units
CREATE TABLE IF NOT EXISTS units (
    id            SERIAL PRIMARY KEY,
    unit_number   VARCHAR(20)    NOT NULL,
    address       VARCHAR(255)   NOT NULL,
    type          VARCHAR(50)    DEFAULT 'apartment' CHECK (type IN ('apartment', 'studio', 'villa', 'commercial', 'parking')),
    rent_amount   NUMERIC(12,2)  NOT NULL DEFAULT 0,
    status        VARCHAR(20)    DEFAULT 'vacant' CHECK (status IN ('occupied', 'vacant', 'maintenance')),
    bedrooms      INT            DEFAULT 1,
    bathrooms     INT            DEFAULT 1,
    area_sqm      NUMERIC(8,2),
    created_at    TIMESTAMPTZ    DEFAULT NOW(),
    updated_at    TIMESTAMPTZ    DEFAULT NOW()
);

-- Leases
CREATE TABLE IF NOT EXISTS leases (
    id            SERIAL PRIMARY KEY,
    tenant_id     INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    unit_id       INT NOT NULL REFERENCES units(id)   ON DELETE CASCADE,
    start_date    DATE NOT NULL,
    end_date      DATE NOT NULL,
    monthly_rent  NUMERIC(12,2) NOT NULL,
    deposit       NUMERIC(12,2) DEFAULT 0,
    status        VARCHAR(20)   DEFAULT 'active' CHECK (status IN ('active', 'expired', 'terminated')),
    created_at    TIMESTAMPTZ   DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

-- Transactions (payments / charges)
CREATE TABLE IF NOT EXISTS transactions (
    id            SERIAL PRIMARY KEY,
    lease_id      INT NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
    amount        NUMERIC(12,2) NOT NULL,
    type          VARCHAR(20)   DEFAULT 'rent' CHECK (type IN ('rent', 'deposit', 'penalty', 'other')),
    status        VARCHAR(20)   DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'late', 'cancelled')),
    due_date      DATE NOT NULL,
    paid_date     DATE,
    notes         TEXT,
    created_at    TIMESTAMPTZ   DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_status   ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_due_date ON transactions(due_date);
CREATE INDEX IF NOT EXISTS idx_leases_tenant         ON leases(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leases_unit           ON leases(unit_id);
CREATE INDEX IF NOT EXISTS idx_units_status          ON units(status);
