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

-- Aufruf:   psql --dbname=hochschule --username=postgres --file=/init/hochschule/sql/copy-csv.sql

SET search_path TO hochschule;

-- https://www.postgresql.org/docs/current/sql-copy.html
-- Reihenfolge: erst die Eltern-Tabelle, dann die Tabellen mit Fremdschluessel
COPY hochschule FROM '/init/hochschule/csv/hochschule.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY adresse FROM '/init/hochschule/csv/adresse.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY student FROM '/init/hochschule/csv/student.csv' (FORMAT csv, DELIMITER ';', HEADER true);

-- Identity-Sequenzen nach expliziten IDs aus CSV zuruecksetzen
SELECT setval(pg_get_serial_sequence('hochschule.hochschule', 'id'), COALESCE((SELECT MAX(id) FROM hochschule.hochschule), 999));
SELECT setval(pg_get_serial_sequence('hochschule.adresse', 'id'), COALESCE((SELECT MAX(id) FROM hochschule.adresse), 999));
SELECT setval(pg_get_serial_sequence('hochschule.student', 'id'), COALESCE((SELECT MAX(id) FROM hochschule.student), 999));
