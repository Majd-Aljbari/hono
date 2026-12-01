import {
    type HochschuleCreateInput,
    type HochschuleUpdateInput,
} from '../validation/hochschule-validation.mts';
import {
    HochschuleNameExistsError,
    HochschuleNotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from './errors.mts';
import { HochschuleRepository } from '../repository/hochschule-repository.mts';
import { getLogger } from '../../logger/logger.mts';

export class HochschuleWriteService {
    readonly #logger = getLogger(HochschuleWriteService.name);
    readonly #repository: HochschuleRepository;

    constructor(repository: HochschuleRepository = new HochschuleRepository()) {
        this.#repository = repository;
    }

    async create(input: HochschuleCreateInput): Promise<number> {
        this.#logger.debug('create: input=%o', input);

        const nameExists = await this.#repository.existsByName(input.name);
        if (nameExists) {
            throw new HochschuleNameExistsError(input.name);
        }

        return await this.#repository.create(input);
    }

    async update(params: {
        readonly id: number;
        readonly version: string | undefined;
        readonly data: HochschuleUpdateInput;
    }): Promise<number> {
        const { id, version, data } = params;
        this.#logger.debug('update: id=%d, version=%s, data=%o', id, version, data);

        const parsedVersion = HochschuleWriteService.#parseVersion(version);

        const existing = await this.#repository.findRawById(id);
        if (existing === undefined) {
            throw new HochschuleNotFoundError(id);
        }

        if (existing.version !== parsedVersion) {
            throw new VersionOutdatedError(parsedVersion);
        }

        if (data.name !== existing.name) {
            const duplicate = await this.#repository.existsByNameAndNotId(data.name, id);
            if (duplicate) {
                throw new HochschuleNameExistsError(data.name);
            }
        }

        const neueVersion = existing.version + 1;
        await this.#repository.update({
            id,
            name: data.name,
            homepage: data.homepage === undefined ? existing.homepage : data.homepage,
            version: neueVersion,
        });

        return neueVersion;
    }

    // async delete(id: number): Promise<boolean> {
    //     this.#logger.debug('delete: id=%d', id);
    //     return await this.#repository.deleteById(id);
    // }
    async delete(id: number): Promise<void> {
        this.#logger.debug('delete: id=%d', id);
        const deleted = await this.#repository.deleteById(id);
        if (!deleted) {
            throw new HochschuleNotFoundError(id);
        }
    }

    static #parseVersion(versionHeader: string | undefined): number {
        if (versionHeader === undefined || versionHeader.length === 0) {
            throw new VersionInvalidError(versionHeader);
        }
        // ETag kann in Anfuehrungszeichen stehen, z. B. "0"
        const cleaned = versionHeader.replaceAll('"', '');
        const parsed = Number.parseInt(cleaned, 10);
        if (Number.isNaN(parsed) || parsed < 0 || String(parsed) !== cleaned) {
            throw new VersionInvalidError(versionHeader);
        }
        return parsed;
    }
}
