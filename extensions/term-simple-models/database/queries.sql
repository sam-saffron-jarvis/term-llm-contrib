-- name: config :one
SELECT value, revision FROM settings WHERE key = 'config';

-- name: save :exec
INSERT INTO settings (key, value, revision) VALUES ('config', :value, 1)
ON CONFLICT(key) DO UPDATE SET value = excluded.value, revision = settings.revision + 1
WHERE settings.revision = :expected;

-- name: seed :exec
INSERT INTO settings (key, value, revision) VALUES ('config', :value, 0)
ON CONFLICT(key) DO NOTHING;
