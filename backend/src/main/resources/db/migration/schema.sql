CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    unit TEXT NOT NULL CHECK (unit IN ('г','мл')),
    zone TEXT NOT NULL,
    icon TEXT NOT NULL,
    minimum INTEGER NOT NULL CHECK (minimum >= 0)
);

CREATE TABLE IF NOT EXISTS drinks (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    volume_ml INTEGER NOT NULL CHECK (volume_ml > 0)
);

-- Каждая строка рецепта задаёт расход одного продукта на порцию напитка в граммах или миллилитрах.
CREATE TABLE IF NOT EXISTS recipes (
    drink_id INTEGER NOT NULL REFERENCES drinks(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    position INTEGER NOT NULL,
    PRIMARY KEY (drink_id, product_id)
);

CREATE TABLE IF NOT EXISTS deliveries (
    id INTEGER PRIMARY KEY,
    number TEXT NOT NULL UNIQUE,
    received_on TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- Каждая позиция поставки образует отдельную партию со своим остатком и сроком годности.
CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY,
    delivery_id INTEGER NOT NULL REFERENCES deliveries(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    initial_quantity INTEGER NOT NULL CHECK (initial_quantity > 0),
    balance INTEGER NOT NULL CHECK (balance BETWEEN 0 AND initial_quantity),
    expires_on TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS batch_consumption ON batches (product_id, expires_on, id);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
    order_id INTEGER NOT NULL REFERENCES orders(id),
    drink_id INTEGER NOT NULL REFERENCES drinks(id),
    portions INTEGER NOT NULL CHECK (portions > 0),
    PRIMARY KEY (order_id, drink_id)
);

CREATE TABLE IF NOT EXISTS movements (
    id INTEGER PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('delivery','order','writeoff')),
    description TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS completed_requests (
    token TEXT PRIMARY KEY,
    operation TEXT NOT NULL,
    payload TEXT NOT NULL,
    result_id INTEGER NOT NULL
);
