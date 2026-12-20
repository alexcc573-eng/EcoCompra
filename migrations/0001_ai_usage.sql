-- Registro de consumo y protección de endpoints de IA de EcoCompra.
-- No se almacenan fotografías, prompts completos ni direcciones IP en texto plano.

CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  feature TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  error_code TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_ip_feature_created
  ON ai_usage (ip_hash, feature, created_at);

CREATE INDEX IF NOT EXISTS idx_ai_usage_feature_created
  ON ai_usage (feature, created_at);
