// oxlint-disable no-magic-numbers
import { BEARER, IF_MATCH, LOCATION } from '../constants.mts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { client } from './client.mts';
import { getToken } from './token.mts';

describe('PUT /rest/:id', () => {
    let adminToken: string;
    let userToken: string;
    let testId: number;
    let currentVersion: number;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');
        userToken = await getToken('user', 'p');

        const created = await client.post<null>(
            '/',
            {
                name: `PUT Test HS ${Date.now()}`,
                homepage: 'https://www.put-test.de',
                adresse: { strasse: 'Putstraße', hausnummer: '1', plz: '66666', ort: 'Putstadt' },
            },
            { headers: { Authorization: `${BEARER} ${adminToken}` } },
        );
        const location = created.headers[LOCATION] as string;
        testId = Number(location.split('/').at(-1));
        currentVersion = 0;
    });

    afterAll(async () => {
        if (testId) {
            await client.delete(`/${testId}`, {
                headers: { Authorization: `${BEARER} ${adminToken}` },
            });
        }
    });

    it('aktualisieren als admin - 204', async () => {
        const { status, headers } = await client.put(
            `/${testId}`,
            { name: `PUT Updated ${Date.now()}`, homepage: 'https://www.updated.de' },
            {
                headers: {
                    Authorization: `${BEARER} ${adminToken}`,
                    [IF_MATCH]: `"${currentVersion}"`,
                },
            },
        );

        expect(status).toBe(204);
        const newEtag = headers.etag as string;
        expect(newEtag).toMatch(/^"\d+"$/u);
        currentVersion++;
    });

    it('aktualisieren als user - 204', async () => {
        const { status } = await client.put(
            `/${testId}`,
            { name: `PUT User Updated ${Date.now()}` },
            {
                headers: {
                    Authorization: `${BEARER} ${userToken}`,
                    [IF_MATCH]: `"${currentVersion}"`,
                },
            },
        );

        expect(status).toBe(204);
        currentVersion++;
    });

    it('veraltete Versionsnummer - 412', async () => {
        const { status } = await client.put(
            `/${testId}`,
            { name: `PUT Veraltet ${Date.now()}` },
            {
                headers: {
                    Authorization: `${BEARER} ${adminToken}`,
                    [IF_MATCH]: '"0"',
                },
            },
        );

        expect(status).toBe(412);
    });

    it('fehlende Versionsnummer - 412', async () => {
        const { status } = await client.put(
            `/${testId}`,
            { name: `PUT Ohne Version ${Date.now()}` },
            { headers: { Authorization: `${BEARER} ${adminToken}` } },
        );

        expect(status).toBe(412);
    });

    it('nicht-vorhandene ID - 404', async () => {
        const { status } = await client.put(
            '/999999',
            { name: 'Nicht Vorhanden' },
            {
                headers: {
                    Authorization: `${BEARER} ${adminToken}`,
                    [IF_MATCH]: '"0"',
                },
            },
        );

        expect(status).toBe(404);
    });

    it('ungueltige ID - 400', async () => {
        const { status } = await client.put(
            '/xy',
            { name: 'Ungueltige ID' },
            {
                headers: {
                    Authorization: `${BEARER} ${adminToken}`,
                    [IF_MATCH]: '"0"',
                },
            },
        );

        expect(status).toBe(400);
    });

    it('kein Token - 401', async () => {
        const { status } = await client.put(`/${testId}`, { name: 'Kein Token' });

        expect(status).toBe(401);
    });
});
