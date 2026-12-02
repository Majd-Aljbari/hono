// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

// https://orm.drizzle.team/docs/column-types

import { foreignKey, index, integer, pgSchema, text, timestamp, unique } from 'drizzle-orm/pg-core';

export const hochschuleSchema = pgSchema('hochschule');

// Haupttabelle
export const hochschuleTable = hochschuleSchema.table(
    'hochschule',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        version: integer().default(0).notNull(),
        name: text().notNull(),
        homepage: text(),
        erzeugt: timestamp().defaultNow().notNull(),
        aktualisiert: timestamp().defaultNow().notNull(),
    },
    (table) => [unique('hochschule_name_key').on(table.name)],
);

// 1:1-Beziehung (hochschule_id ist UNIQUE)
export const adresseTable = hochschuleSchema.table(
    'adresse',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        strasse: text().notNull(),
        hausnummer: text().notNull(),
        plz: text().notNull(),
        ort: text().notNull(),
        hochschuleId: integer('hochschule_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.hochschuleId],
            foreignColumns: [hochschuleTable.id],
            name: 'adresse_hochschule_id_fkey',
        }).onDelete('cascade'),
        unique('adresse_hochschule_id_key').on(table.hochschuleId),
        index('adresse_plz_idx').using('btree', table.plz.asc().nullsLast()),
    ],
);

// 1:n-Beziehung
export const studentTable = hochschuleSchema.table(
    'student',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        matrikelnummer: text().notNull(),
        vorname: text().notNull(),
        nachname: text().notNull(),
        email: text().notNull(),
        hochschuleId: integer('hochschule_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.hochschuleId],
            foreignColumns: [hochschuleTable.id],
            name: 'student_hochschule_id_fkey',
        }).onDelete('cascade'),
        unique('student_matrikelnummer_key').on(table.matrikelnummer),
        unique('student_email_key').on(table.email),
        index('student_hochschule_id_idx').using('btree', table.hochschuleId.asc().nullsLast()),
    ],
);
