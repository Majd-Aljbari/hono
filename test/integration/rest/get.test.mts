// oxlint-disable no-magic-numbers, max-lines-per-function, no-hooks, prefer-expect-assertions
import { BEARER, CONTENT_TYPE, IF_NONE_MATCH, LOCATION } from '../constants.mts';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { client } from './client.mts';
import { getToken } from './token.mts';

const ID_VORHANDEN = 1000;
const ID_NICHT_VORHANDEN = 999_999;
const ID_UNGUELTIG = 'xy';
const ETAG_VERALTET = '"0"';
const ETAG_UNGUELTIG = 'ungueltig';

describe('GET /rest/:id', () => {
    let adminToken: string;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');
    });

    test('vorhandene ID - 200', async () => {
        const { status, headers, data } = await client.get<{
            id: number;
            name: string;
            version: number;
        }>(`/${ID_VORHANDEN}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(headers[CONTENT_TYPE]).toContain('application/json');
        expect(data.id).toBe(ID_VORHANDEN);
        expect(data.name).not.toBe('');
        expect(headers['etag']).toMatch(/^"\d+"$/u);
    });

    test('vorhandene ID mit veraltetem ETag - 200', async () => {
        const { status } = await client.get(`/${ID_VORHANDEN}`, {
            headers: {
                Authorization: `${BEARER} ${adminToken}`,
                [IF_NONE_MATCH]: ETAG_VERALTET,
            },
        });

        expect(status).toBe(200);
    });

    test('vorhandene ID mit aktuellem ETag - 304', async () => {
        const first = await client.get<{ version: number }>(`/${ID_VORHANDEN}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });
        const etag = first.headers['etag'] as string;

        const { status } = await client.get(`/${ID_VORHANDEN}`, {
            headers: {
                Authorization: `${BEARER} ${adminToken}`,
                [IF_NONE_MATCH]: etag,
            },
        });

        expect(status).toBe(304);
    });

    test('vorhandene ID mit ungueltigem ETag - 422', async () => {
        const { status } = await client.get(`/${ID_VORHANDEN}`, {
            headers: {
                Authorization: `${BEARER} ${adminToken}`,
                [IF_NONE_MATCH]: ETAG_UNGUELTIG,
            },
        });

        expect(status).toBe(422);
    });

    test('nicht-vorhandene ID - 404', async () => {
        const { status } = await client.get(`/${ID_NICHT_VORHANDEN}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(404);
    });

    test('ungueltige ID - 400', async () => {
        const { status } = await client.get(`/${ID_UNGUELTIG}`, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(400);
    });

    test('kein Token - 401', async () => {
        const { status } = await client.get(`/${ID_VORHANDEN}`);

        expect(status).toBe(401);
    });
});

describe('GET /rest', () => {
    let adminToken: string;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');
    });

    test('alle Hochschulen - 200', async () => {
        const { status, headers, data } = await client.get<unknown[]>('', {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(headers[CONTENT_TYPE]).toContain('application/json');
        expect(data.length).toBeGreaterThan(0);
    });

    test('Suche nach Name - 200', async () => {
        const { status, data } = await client.get<{ name: string }[]>('', {
            params: { name: 'Karlsruhe' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(data.length).toBeGreaterThan(0);
        for (const hs of data) {
            expect(hs.name.toLowerCase()).toContain('karlsruhe');
        }
    });

    test('Suche nach PLZ - 200', async () => {
        const { status, data } = await client.get<{ id: number }[]>('', {
            params: { plz: '76133' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(data.length).toBeGreaterThan(0);
    });

    test('Suche nach Ort - 200', async () => {
        const { status, data } = await client.get<{ id: number }[]>('', {
            params: { ort: 'Karlsruhe' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(data.length).toBeGreaterThan(0);
    });

    test('nicht-vorhandener Name - 404', async () => {
        const { status } = await client.get('', {
            params: { name: 'NICHTVORHANDEN_XYZ' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(404);
    });

    test('kein Token - 401', async () => {
        const { status } = await client.get('');

        expect(status).toBe(401);
    });
});

describe('QUERY /rest', () => {
    let adminToken: string;
    let createdId: number;
    let locationPath: string;

    beforeAll(async () => {
        adminToken = await getToken('admin', 'p');

        const neueHochschule = {
            name: `Query Test HS ${Date.now()}`,
            adresse: { strasse: 'Teststraße', hausnummer: '1', plz: '99999', ort: 'Testort' },
        };
        const created = await client.post<null>('', neueHochschule, {
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });
        locationPath = created.headers[LOCATION] as string;
        const parts = locationPath.split('/');
        createdId = Number(parts.at(-1));
    });

    afterAll(async () => {
        if (createdId) {
            await client.delete(`/${createdId}`, {
                headers: { Authorization: `${BEARER} ${adminToken}` },
            });
        }
    });

    test('Suche nach Name via QUERY - 200', async () => {
        const { status, data } = await client.request<{ name: string }[]>({
            method: 'QUERY',
            url: '',
            data: { name: 'Karlsruhe' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(data.length).toBeGreaterThan(0);
    });

    test('Suche ohne Body via QUERY - 200', async () => {
        const { status, data } = await client.request<unknown[]>({
            method: 'QUERY',
            url: '',
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(200);
        expect(data.length).toBeGreaterThan(0);
    });

    test('nicht-vorhandener Name via QUERY - 404', async () => {
        const { status } = await client.request({
            method: 'QUERY',
            url: '',
            data: { name: 'NICHTVORHANDEN_XYZ' },
            headers: { Authorization: `${BEARER} ${adminToken}` },
        });

        expect(status).toBe(404);
    });

    test('ungueltiges JSON via QUERY - 400', async () => {
        const { status } = await client.request({
            method: 'QUERY',
            url: '',
            data: 'kein-json{{{',
            headers: {
                Authorization: `${BEARER} ${adminToken}`,
                'Content-Type': 'application/json',
            },
        });

        expect(status).toBe(400);
    });

    test('kein Token via QUERY - 401', async () => {
        const { status } = await client.request({
            method: 'QUERY',
            url: '',
            data: { name: 'Karlsruhe' },
        });

        expect(status).toBe(401);
    });
});
