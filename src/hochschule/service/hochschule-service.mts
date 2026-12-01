// import { Pageable, type PageableProps } from '../repository/pageable.mts';
// import { Suchparameter, type SuchparameterProps } from '../repository/suchparameter.mts';
// import { HochschuleNotFoundError } from './errors.mts';
// import { HochschuleRepository } from '../repository/hochschule-repository.mts';
// import { getLogger } from '../../logger/logger.mts';

// export type { SuchparameterProps as HochschuleSuchparameter } from '../repository/suchparameter.mts';

// export class HochschuleService {
//     readonly #logger = getLogger(HochschuleService.name);
//     readonly #repository: HochschuleRepository;

//     constructor(repository: HochschuleRepository = new HochschuleRepository()) {
//         this.#repository = repository;
//     }

//     async findById(id: number) {
//         this.#logger.debug('findById: id=%d', id);

//         const hochschule = await this.#repository.findById(id);
//         if (hochschule === undefined) {
//             throw new HochschuleNotFoundError(id);
//         }

//         return hochschule;
//     }

//     async find(
//         suchparameter: Suchparameter | SuchparameterProps = {},
//         pageable: Pageable | PageableProps = {},
//     ) {
//         const filter = Suchparameter.from(suchparameter);
//         const page = pageable instanceof Pageable ? pageable : Pageable.create(pageable);
//         this.#logger.debug('find: filter=%o, page=%o', filter, page);

//         return await this.#repository.find(filter, page);
//     }

//     async findPage(
//         suchparameter: Suchparameter | SuchparameterProps = {},
//         pageable: Pageable | PageableProps = {},
//     ) {
//         const filter = Suchparameter.from(suchparameter);
//         const page = pageable instanceof Pageable ? pageable : Pageable.create(pageable);
//         this.#logger.debug('findPage: filter=%o, page=%o', filter, page);

//         return await this.#repository.findPage(filter, page);
//     }
// }

import { Pageable, type PageableProps, type Slice } from '../repository/pageable.mts';
import { Suchparameter, type SuchparameterProps } from '../repository/suchparameter.mts';
import { HochschuleDTO } from './hochschule-dto.mts';
import { HochschuleNotFoundError } from './errors.mts';
import { HochschuleRepository } from '../repository/hochschule-repository.mts';
import { getLogger } from '../../logger/logger.mts';

export type { SuchparameterProps as HochschuleSuchparameter } from '../repository/suchparameter.mts';

export class HochschuleService {
    readonly #logger = getLogger(HochschuleService.name);
    readonly #repository: HochschuleRepository;

    constructor(repository: HochschuleRepository = new HochschuleRepository()) {
        this.#repository = repository;
    }

    async findById(id: number): Promise<HochschuleDTO> {
        this.#logger.debug('findById: id=%d', id);

        const hochschule = await this.#repository.findById(id);
        if (hochschule === undefined) {
            throw new HochschuleNotFoundError(id);
        }

        return new HochschuleDTO(hochschule, hochschule.adresseTable, hochschule.studentTable);
    }

    async find(
        suchparameter: Suchparameter | SuchparameterProps = {},
        pageable: Pageable | PageableProps = {},
    ): Promise<HochschuleDTO[]> {
        const filter = Suchparameter.from(suchparameter);
        const page = pageable instanceof Pageable ? pageable : Pageable.create(pageable);
        this.#logger.debug('find: filter=%o, page=%o', filter, page);

        const rows = await this.#repository.find(filter, page);
        return rows.map((row) => new HochschuleDTO(row.hochschule, row.adresse));
    }

    async findPage(
        suchparameter: Suchparameter | SuchparameterProps = {},
        pageable: Pageable | PageableProps = {},
    ): Promise<Slice<HochschuleDTO>> {
        const filter = Suchparameter.from(suchparameter);
        const page = pageable instanceof Pageable ? pageable : Pageable.create(pageable);
        this.#logger.debug('findPage: filter=%o, page=%o', filter, page);

        const slice = await this.#repository.findPage(filter, page);
        return {
            ...slice,
            content: slice.content.map((row) => new HochschuleDTO(row.hochschule, row.adresse)),
        };
    }
}
