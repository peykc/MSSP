CREATE TABLE IF NOT EXISTS daily_visitors (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count >= 0)
);

CREATE TRIGGER IF NOT EXISTS visitor_edges_after_insert_daily
AFTER INSERT ON visitor_edges
BEGIN
  INSERT INTO daily_visitors (day, count)
  VALUES (date(NEW.created_at, 'unixepoch'), 1)
  ON CONFLICT(day) DO UPDATE SET count = count + 1;
END;

INSERT INTO daily_visitors (day, count)
SELECT date(created_at, 'unixepoch') AS day, COUNT(*)
FROM visitor_edges
GROUP BY day
ON CONFLICT(day) DO UPDATE SET count = excluded.count;
