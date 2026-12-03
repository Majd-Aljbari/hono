// oxlint-disable no-magic-numbers
import { BEARER, CONTENT_TYPE, LOCATION } from '../constants.mts';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { client } from './client.mts';
import { getToken } from './token.mts';

const neueHochschule = {
    name: `POST Test Hochschule ${Date.now()}`,
    homepage: 'https://www.test-post.de',
    adresse: {
        strasse: 'Poststraße',
        hausnummer: '42',
        plz: '11111',
        ort: 'Poststadt',
    },
    studenten: [
        {
            matrikelnummer: `MAT${Date.now()}`,
            vorname: 'Max',
            nachname: 'Mustermann',
            email: `max.${Date.now()}@test.de`,
        },
    ],
};

describe('POST /rest', () => {
    let adminToken: string;
    let userToken: string;
    let createdId: number | undefined;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');
        userToken = await getToken('user', 'p');
    });

    afterEach(async () => {
        if (createdId !== undefined) {
            await client.delete(`/${createdId}`, {
                headers: { Authorization: `${BEARER} ${adminToken}` },
            });
            createdId = undefined;
        }
    });

    it('neue Hochschule als admin - 201', async () => {
        const hochschule = {
            ...neueHochschule,
            name: `POST Admin HS ${Date.now()}`,
            adresse: { ...neueHochschule.adresse, plz: '22222' },
            studenten: [
                {
                    matrikelnummer: `A${Date.now()}`,
                    vorname: 'Admin',
                    nachname: 'Test',
                    email: `admin.${Date.now()}@test.de`,
                },
            ],
        };

        const { status, headers } = await client.post<null>('/', hochschule, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(201);
        const location = headers[LOCATION] as string;
        expect(location).toBeTruthy();
        const id = Number(location.split('/').at(-1));
        expect(id).toBeGreaterThan(0);
        createdId = id;
    });

    it('neue Hochschule als user - 201', async () => {
        const hochschule = {
            ...neueHochschule,
            name: `POST User HS ${Date.now()}`,
            adresse: { ...neueHochschule.adresse, plz: '33333' },
            studenten: [
                {
                    matrikelnummer: `U${Date.now()}`,
                    vorname: 'User',
                    nachname: 'Test',
                    email: `user.${Date.now()}@test.de`,
                },
            ],
        };

        const { status, headers } = await client.post<null>('/', hochschule, {
            headers: { Authorization: `${BEARER} ${userToken}` },
        });

        expect(status).toBe(201);
        const location = headers[LOCATION] as string;
        expect(location).toBeTruthy();
        const id = Number(location.split('/').at(-1));
        createdId = id;
    });

    it('bereits existierender Name - 422', async () => {
        const hochschule = {
            name: 'Hochschule Karlsruhe',
            adresse: { strasse: 'Teststr', hausnummer: '1', plz: '44444', ort: 'Testort' },
        };

        const { status } = await client.post('/', hochschule, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(422);
    });

    it('ungueltige Daten (PLZ falsch) - 422', async () => {
        const hochschule = {
            name: `Ungueltig HS ${Date.now()}`,
            adresse: { strasse: 'Teststr', hausnummer: '1', plz: 'FALSCH', ort: 'Testort' },
        };

        const { status } = await client.post('/', hochschule, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(422);
    });

    it('kein Token - 401', async () => {
        const hochschule = {
            name: `Kein Token HS ${Date.now()}`,
            adresse: { strasse: 'Teststr', hausnummer: '1', plz: '55555', ort: 'Testort' },
        };

        const { status } = await client.post('/', hochschule);

        expect(status).toBe(401);
    });
});
