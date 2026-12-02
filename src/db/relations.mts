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

import { adresseTable, hochschuleTable, studentTable } from './schema.mts';
import { defineRelations } from 'drizzle-orm';

// https://orm.drizzle.team/docs/relations-v2
export const relations = defineRelations({ hochschuleTable, adresseTable, studentTable }, (rel) => {
    return {
        hochschuleTable: {
            adresseTable: rel.one.adresseTable({
                from: rel.hochschuleTable.id,
                to: rel.adresseTable.hochschuleId,
            }),
            studentTable: rel.many.studentTable(),
        },
        adresseTable: {
            hochschuleTable: rel.one.hochschuleTable({
                from: rel.adresseTable.hochschuleId,
                to: rel.hochschuleTable.id,
            }),
        },
        studentTable: {
            hochschuleTable: rel.one.hochschuleTable({
                from: rel.studentTable.hochschuleId,
                to: rel.hochschuleTable.id,
            }),
        },
    };
});
