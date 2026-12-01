import { AdresseDTO, type AdresseSelect } from './adresse-dto.mts';
import { StudentDTO, type StudentSelect } from './student-dto.mts';
import { hochschuleTable } from '../../db/schema.mts';

export type HochschuleSelect = typeof hochschuleTable.$inferSelect;

export class HochschuleDTO {
    id: number;
    version: number;
    name: string;
    homepage: string | null;
    erzeugt: Date;
    aktualisiert: Date;
    adresse?: AdresseDTO;
    studenten?: StudentDTO[];

    constructor(
        drizzleHochschule: HochschuleSelect,
        drizzleAdresse?: AdresseSelect | null,
        drizzleStudenten?: StudentSelect[],
    ) {
        const { id, version, name, homepage, erzeugt, aktualisiert } = drizzleHochschule;
        this.id = id;
        this.version = version;
        this.name = name;
        this.homepage = homepage;
        this.erzeugt = new Date(erzeugt);
        this.aktualisiert = new Date(aktualisiert);
        if (drizzleAdresse !== undefined && drizzleAdresse !== null) {
            this.adresse = new AdresseDTO(drizzleAdresse);
        }
        if (drizzleStudenten !== undefined) {
            this.studenten = drizzleStudenten.map((student) => new StudentDTO(student));
        }
    }
}
