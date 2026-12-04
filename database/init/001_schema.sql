CREATE TABLE IF NOT EXISTS service_items (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('active', 'paused')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO service_items (name, status)
VALUES
    ('api', 'active'),
    ('monitoring', 'active')
ON CONFLICT (name) DO NOTHING;
