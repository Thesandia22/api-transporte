-- API Transporte — schema
-- Banco: PostgreSQL 16+
-- Rode com: psql "$DATABASE_URL" -f sql/schema.sql
-- Ou deixe o docker-compose aplicar este arquivo na primeira subida.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  vehicle_model TEXT NOT NULL,
  vehicle_plate TEXT NOT NULL UNIQUE,
  vehicle_color TEXT,
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'busy', 'offline')),
  rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00
    CHECK (rating >= 0 AND rating <= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS riders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id UUID NOT NULL REFERENCES riders (id) ON DELETE CASCADE,
  driver_id UUID REFERENCES drivers (id) ON DELETE SET NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  distance_km NUMERIC(8, 2) NOT NULL CHECK (distance_km > 0),
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'accepted', 'in_progress', 'completed', 'cancelled')),
  fare NUMERIC(10, 2) NOT NULL CHECK (fare >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_trips_rider ON trips (rider_id);
CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips (driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips (status);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers (status);

-- Dados de exemplo (idempotentes com ON CONFLICT DO NOTHING)
INSERT INTO drivers (name, email, phone, vehicle_model, vehicle_plate, vehicle_color, status)
VALUES
  ('Ana Souza', 'ana.souza@exemplo.com', '(48) 99999-0001', 'Chevrolet Onix', 'ABC1D23', 'Branco', 'available'),
  ('Carlos Lima', 'carlos.lima@exemplo.com', '(48) 99999-0002', 'Fiat Argo', 'DEF4G56', 'Prata', 'available')
ON CONFLICT (email) DO NOTHING;

INSERT INTO riders (name, email, phone)
VALUES
  ('Miguel Mendez', 'miguel@exemplo.com', '(48) 99137-4429'),
  ('Maria Silva', 'maria.silva@exemplo.com', '(48) 99999-0003')
ON CONFLICT (email) DO NOTHING;
