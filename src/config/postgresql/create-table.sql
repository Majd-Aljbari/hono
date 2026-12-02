-- Copyright (C) 2022 - present Juergen Zimmermann, Hochschule Karlsruhe
--
-- This program is free software: you can redistribute it and/or modify
-- it under the terms of the GNU General Public License as published by
-- the Free Software Foundation, either version 3 of the License, or
-- (at your option) any later version.
--
-- This program is distributed in the hope that it will be useful,
-- but WITHOUT ANY WARRANTY; without even the implied warranty of
-- MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
-- GNU General Public License for more details.
--
-- You should have received a copy of the GNU General Public License
-- along with this program.  If not, see <https://www.gnu.org/licenses/>.

-- Aufruf:   psql --dbname=hochschule --username=hochschule --file=/init/hochschule/sql/create-table.sql

-- Indexe auflisten:
-- psql --dbname=hochschule --username=hochschule
--  SELECT   tablename, indexname, indexdef, tablespace
--  FROM     pg_indexes
--  WHERE    schemaname = 'hochschule'
--  ORDER BY tablename, indexname;
--  \q

-- https://www.postgresql.org/docs/current/manage-ag-tablespaces.html
SET default_tablespace = hochschulespace;

-- "user-private schema" (Default-Schema: public)
CREATE SCHEMA IF NOT EXISTS AUTHORIZATION hochschule;

ALTER ROLE hochschule SET search_path = 'hochschule';
set search_path to 'hochschule';

CREATE TABLE IF NOT EXISTS hochschule (
    id            integer GENERATED ALWAYS AS IDENTITY(START WITH 1000) PRIMARY KEY,
    version       integer NOT NULL DEFAULT 0,
    name          text NOT NULL UNIQUE,
    homepage      text,
    erzeugt       timestamp NOT NULL DEFAULT NOW(),
    aktualisiert  timestamp NOT NULL DEFAULT NOW()
);

-- 1:1-Beziehung: UNIQUE auf dem Fremdschluessel
CREATE TABLE IF NOT EXISTS adresse (
    id             integer GENERATED ALWAYS AS IDENTITY(START WITH 1000) PRIMARY KEY,
    strasse        text NOT NULL,
    hausnummer     text NOT NULL,
    plz            text NOT NULL CHECK (plz ~ '^\d{5}$'),
    ort            text NOT NULL,
    hochschule_id  integer NOT NULL UNIQUE REFERENCES hochschule ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS adresse_plz_idx ON adresse(plz);

-- 1:n-Beziehung: Fremdschluessel ohne UNIQUE
CREATE TABLE IF NOT EXISTS student (
    id              integer GENERATED ALWAYS AS IDENTITY(START WITH 1000) PRIMARY KEY,
    matrikelnummer  text NOT NULL UNIQUE,
    vorname         text NOT NULL,
    nachname        text NOT NULL,
    email           text NOT NULL UNIQUE,
    hochschule_id   integer NOT NULL REFERENCES hochschule ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS student_hochschule_id_idx ON student(hochschule_id);
