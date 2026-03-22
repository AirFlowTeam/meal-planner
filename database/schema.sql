-- Sessions table: one row per user interaction
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  user_params TEXT NOT NULL,         -- JSON: UserParams
  feedback_history TEXT DEFAULT '[]' -- JSON: string[]
);

-- Meal plans: one per session (overwritten on regeneration)
CREATE TABLE IF NOT EXISTS meal_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  plan_data TEXT NOT NULL,   -- JSON: MealPlan
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

-- Aggregated ingredients per session
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  ingredient_data TEXT NOT NULL, -- JSON: AggregatedIngredient[]
  created_at TEXT NOT NULL
);

-- Shopping items per session
CREATE TABLE IF NOT EXISTS shopping_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  item_data TEXT NOT NULL,  -- JSON: ShoppingItem[]
  created_at TEXT NOT NULL
);

-- Indexes for fast session lookups
CREATE INDEX IF NOT EXISTS idx_meal_plans_session ON meal_plans(session_id);
CREATE INDEX IF NOT EXISTS idx_ingredients_session ON ingredients(session_id);
CREATE INDEX IF NOT EXISTS idx_shopping_items_session ON shopping_items(session_id);
