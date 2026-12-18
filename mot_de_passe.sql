ALTER TABLE utilisateur
  ADD reset_token VARCHAR(64) NULL,
  ADD reset_expire DATETIME NULL;
