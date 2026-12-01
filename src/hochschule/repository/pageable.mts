const DEFAULT_PAGE_NUMBER = 0;
const DEFAULT_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;

export interface PageableProps {
    readonly number?: number | string | undefined;
    readonly size?: number | string | undefined;
}

export interface Slice<T> {
    readonly content: readonly T[];
    readonly totalElements: number;
    readonly number: number;
    readonly size: number;
}

export class Pageable {
    readonly number: number;
    readonly size: number;

    constructor(props: PageableProps = {}) {
        const parsedNumber = Pageable.#parsePositiveInt(props.number, DEFAULT_PAGE_NUMBER);
        const parsedSize = Pageable.#parsePositiveInt(props.size, DEFAULT_PAGE_SIZE);

        this.number = parsedNumber;
        this.size = Math.min(Math.max(parsedSize, 1), MAX_PAGE_SIZE);
    }

    get offset(): number {
        return this.number * this.size;
    }

    get limit(): number {
        return this.size;
    }

    static create(props?: PageableProps): Pageable {
        return new Pageable(props);
    }

    static #parsePositiveInt(value: number | string | undefined, fallback: number): number {
        if (value === undefined) {
            return fallback;
        }
        const parsed = typeof value === 'number' ? value : Number.parseInt(value, 10);
        if (Number.isNaN(parsed) || parsed < 0) {
            return fallback;
        }
        return parsed;
    }
}
