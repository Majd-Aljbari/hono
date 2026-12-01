import { adresseTable } from '../../db/schema.mts';

export type AdresseSelect = typeof adresseTable.$inferSelect;

export class AdresseDTO {
    id: number;
    strasse: string;
    hausnummer: string;
    plz: string;
    ort: string;

    constructor(drizzleObj: AdresseSelect) {
        const { id, strasse, hausnummer, plz, ort } = drizzleObj;
        this.id = id;
        this.strasse = strasse;
        this.hausnummer = hausnummer;
        this.plz = plz;
        this.ort = ort;
    }
}
