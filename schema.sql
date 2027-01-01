CREATE TABLE forms (token TEXT PRIMARY KEY, customer_id INTEGER NOT NULL, expires INTEGER NOT NULL, data TEXT, status TEXT DEFAULT 'Pending');
