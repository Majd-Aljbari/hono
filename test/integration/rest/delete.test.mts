// oxlint-disable no-magic-numbers, max-lines-per-function
import { BEARER, LOCATION } from '../constants.mts';
import { beforeAll, describe, expect, test } from 'vitest';
import { client } from './client.mts';
import { getToken } from './token.mts';

describe('DELETE /rest/:id', () => {
    let adminToken: string;
    let userToken: string;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');
        userToken = await getToken('user', 'p');
    });

    const createHochschule = async (token: string) => {
        const created = await client.post<null>(
            '',
            {
                name: `Delete Test HS ${Date.now()}`,
                adresse: {
                    strasse: 'Löschstraße',
                    hausnummer: '1',
                    plz: '77777',
                    ort: 'Löschstadt',
                },
            },
            { headers: { Authorization: `${BEARER} ${token}` } },
        );
        const location = created.headers[LOCATION] as string;
        return Number(location.split('/').at(-1));
    };

    test('loeschen als admin - 204', async () => {
        const id = await createHochschule(adminToken);

        const { status } = await client.delete(`/${id}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(204);
    });

    test('nicht-vorhandene ID - 404', async () => {
        const { status } = await client.delete('/999999', {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(404);
    });

    test('ungueltige ID - 400', async () => {
        const { status } = await client.delete('/xy', {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(400);
    });

    test('kein Token - 401', async () => {
        const id = await createHochschule(adminToken);

        const { status } = await client.delete(`/${id}`);

        await client.delete(`/${id}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(401);
    });

    test('als user (verboten) - 403', async () => {
        const id = await createHochschule(adminToken);

        const { status } = await client.delete(`/${id}`, {
            headers: { Authorization: `${BEARER} ${userToken}` },
        });

        await client.delete(`/${id}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(403);
    });
});
