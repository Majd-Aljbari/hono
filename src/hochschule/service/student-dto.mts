import { studentTable } from '../../db/schema.mts';

export type StudentSelect = typeof studentTable.$inferSelect;

export class StudentDTO {
    id: number;
    matrikelnummer: string;
    vorname: string;
    nachname: string;
    email: string;

    constructor(drizzleObj: StudentSelect) {
        const { id, matrikelnummer, vorname, nachname, email } = drizzleObj;
        this.id = id;
        this.matrikelnummer = matrikelnummer;
        this.vorname = vorname;
        this.nachname = nachname;
        this.email = email;
    }
}
