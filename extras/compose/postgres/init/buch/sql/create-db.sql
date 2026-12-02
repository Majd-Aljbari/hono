CREATE USER hochschule PASSWORD 'p';

CREATE DATABASE hochschule;

GRANT ALL ON DATABASE hochschule TO hochschule;

CREATE TABLESPACE hochschulespace OWNER hochschule LOCATION '/tablespace/hochschule';

-- fuer COPY aus CSV-Dateien
GRANT pg_read_server_files TO hochschule;
