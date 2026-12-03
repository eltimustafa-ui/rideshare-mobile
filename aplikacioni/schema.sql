-- Skedari: schema.sql (brenda aplikacionit, pranë package.json)
-- Të dhëna fiktive për laboratorin; ekzekutohet në Neon SQL Editor.
CREATE TABLE IF NOT EXISTS udhetimet (
  id TEXT PRIMARY KEY,
  nisja TEXT NOT NULL,
  destinacioni TEXT NOT NULL,
  ora TEXT NOT NULL CHECK (ora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  vendtakimi TEXT NOT NULL,
  vende INTEGER NOT NULL CHECK (vende >= 0)
);

INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende)
VALUES
  ('1', 'Prishtinë', 'AAB', '08:00', 'Stacioni i autobusëve', 2),
  ('2', 'Fushë Kosovë', 'AAB', '08:15', 'Te stacioni kryesor', 1),
  ('3', 'Lipjan', 'AAB', '07:45', 'Qendra e qytetit', 0)
ON CONFLICT (id) DO NOTHING;

SELECT * FROM udhetimet ORDER BY id;

-- Java 10: kërkesat dhe gjendja e tyre ruhen në Neon.
CREATE TABLE IF NOT EXISTS kerkesa_vendesh (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  udhetimi_id TEXT NOT NULL REFERENCES udhetimet(id),
  udhetari_id TEXT NOT NULL REFERENCES profilet(github_id),
  status TEXT NOT NULL DEFAULT 'nepritje'
    CHECK (status IN ('nepritje', 'pranuar')),
  krijuar_ne TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  perditesuar_ne TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (udhetimi_id, udhetari_id)
);

CREATE INDEX IF NOT EXISTS kerkesa_udhetimi_idx
  ON kerkesa_vendesh(udhetimi_id);
CREATE INDEX IF NOT EXISTS kerkesa_udhetari_idx
  ON kerkesa_vendesh(udhetari_id);

-- Pronari fillestar i udhëtimit 2 për testim. Zëvendësoje github_id me
-- ID-në reale të llogarisë shofer gjatë laboratorit nëse është e nevojshme.
INSERT INTO profilet (github_id, emri, roli)
VALUES ('DEMO-SHOFER-2', 'Dritoni (demo)', 'shofer')
ON CONFLICT (github_id) DO NOTHING;
UPDATE udhetimet SET shofer_id = 'DEMO-SHOFER-2'
WHERE id = '2' AND shofer_id IS NULL;

-- Java 11: përgjigjja e shoferit ruhet si njoftim personal i udhëtarit.
CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kerkesa_id BIGINT NOT NULL UNIQUE
    REFERENCES kerkesa_vendesh(id) ON DELETE CASCADE,
  marresi_id TEXT NOT NULL REFERENCES profilet(github_id),
  lloji TEXT NOT NULL CHECK (lloji IN ('pranuar', 'refuzuar')),
  krijuar_ne TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lexuar_ne TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS njoftimet_marresi_krijuar_idx
  ON njoftimet(marresi_id, krijuar_ne DESC);
CREATE INDEX IF NOT EXISTS njoftimet_palexuara_idx
  ON njoftimet(marresi_id)
  WHERE lexuar_ne IS NULL;
