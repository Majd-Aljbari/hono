export interface SuchparameterProps {
    readonly name?: string | undefined;
    readonly ort?: string | undefined;
    readonly plz?: string | undefined;
}

export class Suchparameter {
    readonly name: string | undefined;
    readonly ort: string | undefined;
    readonly plz: string | undefined;

    constructor(props: SuchparameterProps = {}) {
        this.name = Suchparameter.#normalize(props.name);
        this.ort = Suchparameter.#normalize(props.ort);
        this.plz = Suchparameter.#normalize(props.plz);
    }

    get isEmpty(): boolean {
        return this.name === undefined && this.ort === undefined && this.plz === undefined;
    }

    static from(input?: Suchparameter | SuchparameterProps): Suchparameter {
        if (input instanceof Suchparameter) {
            return input;
        }
        return new Suchparameter(input);
    }

    static #normalize(value: string | undefined): string | undefined {
        const trimmed = value?.trim();
        return trimmed !== undefined && trimmed.length > 0 ? trimmed : undefined;
    }
}
