CREATE TABLE IF NOT EXISTS country (
    country_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    country_name VARCHAR(30) NOT NULL,
    popular_site VARCHAR(50) NOT NULL,
    capital VARCHAR(30) NOT NULL,
    population INTEGER NOT NULL CHECK (population >= 0),
    visited VARCHAR(1) CHECK (visited IN ('Y', 'N'))
);

CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL
);

-- Bring the original classroom schema into line while preserving its rows.
DO $$
DECLARE
    generation text;
    next_id bigint;
BEGIN
    SELECT identity_generation INTO generation
        FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'country'
            AND column_name = 'country_id';

    IF generation = 'BY DEFAULT' THEN
        LOCK TABLE country IN ACCESS EXCLUSIVE MODE;
        ALTER TABLE country ALTER COLUMN country_id SET GENERATED ALWAYS;
        SELECT GREATEST(
            COALESCE(MAX(country_id)::bigint + 1, 1),
            COALESCE(pg_sequence_last_value(pg_get_serial_sequence('country', 'country_id')::regclass) + 1, 1)
        ) INTO next_id FROM country;
        EXECUTE format('ALTER TABLE country ALTER COLUMN country_id RESTART WITH %s', next_id);
    END IF;

    IF NOT EXISTS (
        SELECT FROM pg_constraint WHERE conrelid = 'country'::regclass AND contype = 'p'
    ) THEN
        ALTER TABLE country ADD PRIMARY KEY (country_id);
    END IF;

    IF EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'country'
            AND column_name = 'population' AND data_type = 'bigint'
    ) THEN
        ALTER TABLE country ALTER COLUMN population TYPE INTEGER;
    END IF;

    IF NOT EXISTS (
        SELECT FROM pg_constraint WHERE conrelid = 'country'::regclass
            AND conname = 'country_population_check'
    ) THEN
        ALTER TABLE country ADD CONSTRAINT country_population_check CHECK (population >= 0);
    END IF;

    IF NOT EXISTS (
        SELECT FROM pg_constraint WHERE conrelid = 'country'::regclass
            AND conname = 'country_visited_check'
    ) THEN
        ALTER TABLE country ADD CONSTRAINT country_visited_check CHECK (visited IN ('Y', 'N'));
    END IF;
END
$$;
