// oxlint-disable-next-line max-classes-per-file
export class HochschuleNotFoundError extends Error {
    constructor(id: number) {
        super(`Hochschule mit ID ${id} wurde nicht gefunden.`);
        this.name = 'HochschuleNotFoundError';
    }
}

export class HochschuleNameExistsError extends Error {
    constructor(name: string) {
        super(`Eine Hochschule mit dem Namen "${name}" existiert bereits.`);
        this.name = 'HochschuleNameExistsError';
    }
}

export class VersionInvalidError extends Error {
    constructor(version: string | undefined) {
        super(`Ungueltige Versionsnummer im If-Match-Header: ${version ?? 'fehlt'}`);
        this.name = 'VersionInvalidError';
    }
}

export class VersionOutdatedError extends Error {
    constructor(version: number) {
        super(`Die Versionsnummer ${version} ist veraltet.`);
        this.name = 'VersionOutdatedError';
    }
}
