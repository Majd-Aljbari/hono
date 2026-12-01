// oxlint-disable sort-imports
import { adresseTable, hochschuleTable, studentTable } from '../../db/schema.mts';
import { type HochschuleCreateInput } from '../validation/hochschule-validation.mts';
import { Pageable, type Slice } from './pageable.mts';
import { type SQL, and, asc, count, eq, ilike, ne } from 'drizzle-orm';
import { Suchparameter } from './suchparameter.mts';
import { db } from '../../config/db.mts';
import { getLogger } from '../../logger/logger.mts';

export interface HochschuleUpdateRepoInput {
    readonly id: number;
    readonly name: string;
    readonly homepage: string | null;
    readonly version: number;
}

export class HochschuleRepository {
    readonly #logger = getLogger(HochschuleRepository.name);

    async findById(id: number) {
        this.#logger.debug('findById: id=%d', id);
        return await db.query.hochschuleTable.findFirst({
            where: { id },
            with: {
                adresseTable: true,
                studentTable: true,
            },
        });
    }

    async findRawById(id: number) {
        this.#logger.debug('findRawById: id=%d', id);
        const [hochschule] = await db
            .select()
            .from(hochschuleTable)
            .where(eq(hochschuleTable.id, id));
        return hochschule;
    }

    async find(
        suchparameter: Suchparameter = new Suchparameter(),
        pageable: Pageable = new Pageable(),
    ) {
        this.#logger.debug('find: suchparameter=%o, pageable=%o', suchparameter, pageable);
        const whereClause = HochschuleRepository.#buildWhereClause(suchparameter);

        return await db
            .select({
                hochschule: hochschuleTable,
                adresse: adresseTable,
            })
            .from(hochschuleTable)
            .leftJoin(adresseTable, eq(adresseTable.hochschuleId, hochschuleTable.id))
            .where(whereClause)
            .orderBy(asc(hochschuleTable.id))
            .limit(pageable.limit)
            .offset(pageable.offset);
    }

    async findPage(
        suchparameter: Suchparameter = new Suchparameter(),
        pageable: Pageable = new Pageable(),
    ): Promise<
        Slice<{
            hochschule: typeof hochschuleTable.$inferSelect;
            adresse: typeof adresseTable.$inferSelect | null;
        }>
    > {
        this.#logger.debug('findPage: suchparameter=%o, pageable=%o', suchparameter, pageable);
        const whereClause = HochschuleRepository.#buildWhereClause(suchparameter);

        const [content, totalResult] = await Promise.all([
            this.find(suchparameter, pageable),
            db
                .select({ total: count() })
                .from(hochschuleTable)
                .leftJoin(adresseTable, eq(adresseTable.hochschuleId, hochschuleTable.id))
                .where(whereClause),
        ]);

        const totalElements = totalResult[0]?.total ?? 0;

        return {
            content,
            totalElements,
            number: pageable.number,
            size: pageable.size,
        };
    }

    async existsByName(name: string): Promise<boolean> {
        this.#logger.debug('existsByName: name=%s', name);
        const existing = await db
            .select({ id: hochschuleTable.id })
            .from(hochschuleTable)
            .where(eq(hochschuleTable.name, name));
        return existing.length > 0;
    }

    async existsByNameAndNotId(name: string, id: number): Promise<boolean> {
        this.#logger.debug('existsByNameAndNotId: name=%s, id=%d', name, id);
        const duplicate = await db
            .select({ id: hochschuleTable.id })
            .from(hochschuleTable)
            .where(and(eq(hochschuleTable.name, name), ne(hochschuleTable.id, id)));
        return duplicate.length > 0;
    }

    async create(input: HochschuleCreateInput): Promise<number> {
        this.#logger.debug('create: input=%o', input);

        return await db.transaction(async (tx) => {
            const [neueHochschule] = await tx
                .insert(hochschuleTable)
                .values({
                    name: input.name,
                    homepage: input.homepage ?? null,
                })
                .returning({ id: hochschuleTable.id });

            if (neueHochschule === undefined) {
                throw new Error('Hochschule konnte nicht angelegt werden.');
            }

            await tx.insert(adresseTable).values({
                strasse: input.adresse.strasse,
                hausnummer: input.adresse.hausnummer,
                plz: input.adresse.plz,
                ort: input.adresse.ort,
                hochschuleId: neueHochschule.id,
            });

            if (input.studenten !== undefined && input.studenten.length > 0) {
                await tx.insert(studentTable).values(
                    input.studenten.map((student) => {
                        return {
                            matrikelnummer: student.matrikelnummer,
                            vorname: student.vorname,
                            nachname: student.nachname,
                            email: student.email,
                            hochschuleId: neueHochschule.id,
                        };
                    }),
                );
            }

            return neueHochschule.id;
        });
    }

    async update(input: HochschuleUpdateRepoInput): Promise<void> {
        this.#logger.debug('update: input=%o', input);
        await db
            .update(hochschuleTable)
            .set({
                name: input.name,
                homepage: input.homepage,
                version: input.version,
                aktualisiert: new Date(),
            })
            .where(eq(hochschuleTable.id, input.id));
    }

    async deleteById(id: number): Promise<boolean> {
        this.#logger.debug('deleteById: id=%d', id);
        const deleted = await db
            .delete(hochschuleTable)
            .where(eq(hochschuleTable.id, id))
            .returning({ id: hochschuleTable.id });
        return deleted.length > 0;
    }

    static #buildWhereClause(suchparameter: Suchparameter): SQL | undefined {
        const conditions: SQL[] = [];

        if (suchparameter.name !== undefined) {
            conditions.push(ilike(hochschuleTable.name, `%${suchparameter.name}%`));
        }

        if (suchparameter.ort !== undefined) {
            conditions.push(ilike(adresseTable.ort, `%${suchparameter.ort}%`));
        }

        if (suchparameter.plz !== undefined) {
            conditions.push(eq(adresseTable.plz, suchparameter.plz));
        }

        return conditions.length > 0 ? and(...conditions) : undefined;
    }
}
