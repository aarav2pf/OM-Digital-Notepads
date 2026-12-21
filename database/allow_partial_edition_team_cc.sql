ALTER TABLE IF EXISTS edition_team_ccs
  DROP CONSTRAINT IF EXISTS edition_team_ccs_name_check;

ALTER TABLE IF EXISTS edition_team_ccs
  ALTER COLUMN name DROP NOT NULL;
