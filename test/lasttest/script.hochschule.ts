// oxlint-disable func-style
// oxlint-disable no-magic-numbers
// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

// Aufruf:
//   cd test\lasttest
//   k6 run --features native-histograms script.hochschule.ts

import { type Options } from 'k6/options';
// @ts-expect-error https://github.com/grafana/k6-jslib-testing
import { expect } from 'https://jslib.k6.io/k6-testing/0.6.1/index.js';
import http from 'k6/http';
import { sleep } from 'k6';

const baseUrl = 'https://localhost:3000';
const restUrl = `${baseUrl}/rest`;
const graphqlUrl = `${baseUrl}/graphql`;
const tokenUrl = `${baseUrl}/auth/token`;

const ids = [1000, 1001, 1002, 1003];
const idsVersion0 = [1001, 1002, 1003];
const namen = ['Karlsruhe', 'Institut', 'Baden', 'Pforzheim', 'Heilbronn'];
const namenNichtVorhanden = ['qqq', 'xxx', 'yyy', 'zzz'];
const orte = ['Karlsruhe', 'Mannheim', 'Pforzheim'];
const plzWerte = ['76133', '76131', '68163', '75175'];

const tlsDir = '../../src/config/tls';
const cert = open(`${tlsDir}/certificate.crt`);
const key = open(`${tlsDir}/key.pem`);

type SetupData = { readonly token: string };

export function setup() {
    const body = { username: 'admin', password: 'p' };
    const tokenResponse = http.request<'text'>('QUERY', tokenUrl, JSON.stringify(body));

    if (tokenResponse.status !== 200) {
        throw new Error(
            `setup: Token nicht erhalten. status=${tokenResponse.status}, body=${tokenResponse.body}`,
        );
    }

    const token = JSON.parse(tokenResponse.body).access_token;
    console.log('Token erhalten.');
    return { token };
}

const rampUpDuration = '5s';
const steadyDuration = '22s';
const rampDownDuration = '3s';

export const options: Options = {
    batchPerHost: 50,

    scenarios: {
        get_id: {
            exec: 'getById',
            executor: 'ramping-vus',
            stages: [
                { target: 2, duration: rampUpDuration },
                { target: 2, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_id_not_modified: {
            exec: 'getByIdNotModified',
            executor: 'ramping-vus',
            stages: [
                { target: 5, duration: rampUpDuration },
                { target: 5, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_name: {
            exec: 'getByName',
            executor: 'ramping-vus',
            stages: [
                { target: 20, duration: rampUpDuration },
                { target: 20, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_ort: {
            exec: 'getByOrt',
            executor: 'ramping-vus',
            stages: [
                { target: 10, duration: rampUpDuration },
                { target: 10, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_plz: {
            exec: 'getByPlz',
            executor: 'ramping-vus',
            stages: [
                { target: 10, duration: rampUpDuration },
                { target: 10, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        post_hochschule: {
            exec: 'postHochschule',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        query_hochschule: {
            exec: 'queryHochschule',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        query_hochschulen: {
            exec: 'queryHochschulen',
            executor: 'ramping-vus',
            stages: [
                { target: 5, duration: rampUpDuration },
                { target: 5, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_name_nicht_vorhanden: {
            exec: 'getByNameNichtVorhanden',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
    },

    tlsAuth: [{ cert, key }],
    tlsVersion: http.TLS_1_3, // DevSkim: ignore DS440000
    insecureSkipTLSVerify: true,
};

export function getById(data: SetupData) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    const response = http.get(`${restUrl}/${id}`, {
        headers: { Authorization: `Bearer ${data.token}` },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}

export function getByIdNotModified(data: SetupData) {
    const id = idsVersion0[Math.floor(Math.random() * idsVersion0.length)];
    const response = http.get(`${restUrl}/${id}`, {
        headers: { Authorization: `Bearer ${data.token}`, 'If-None-Match': '"0"' },
    });

    expect(response.status).toBe(304);
    sleep(1);
}

export function getByName(data: SetupData) {
    const name = namen[Math.floor(Math.random() * namen.length)];
    const response = http.get(`${restUrl}?name=${name}`, {
        headers: { Authorization: `Bearer ${data.token}` },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}

export function getByOrt(data: SetupData) {
    const ort = orte[Math.floor(Math.random() * orte.length)];
    const response = http.get(`${restUrl}?ort=${ort}`, {
        headers: { Authorization: `Bearer ${data.token}` },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}

export function getByPlz(data: SetupData) {
    const plz = plzWerte[Math.floor(Math.random() * plzWerte.length)];
    const response = http.get(`${restUrl}?plz=${plz}`, {
        headers: { Authorization: `Bearer ${data.token}` },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}

export function getByNameNichtVorhanden(data: SetupData) {
    const name = namenNichtVorhanden[Math.floor(Math.random() * namenNichtVorhanden.length)];
    const response = http.get(`${restUrl}?name=${name}`, {
        headers: { Authorization: `Bearer ${data.token}` },
    });

    expect(response.status).toBe(404);
    sleep(1);
}

export function postHochschule() {
    const tokenResponse = http.request<'text'>(
        'QUERY',
        tokenUrl,
        JSON.stringify({ username: 'admin', password: 'p' }),
    );
    expect(tokenResponse.status).toBe(200);
    const token = JSON.parse(tokenResponse.body).access_token;

    const hochschule = {
        name: `k6-HS-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        homepage: 'https://www.k6-test.de',
        adresse: {
            strasse: 'k6-Straße',
            hausnummer: '1',
            plz: `${Math.floor(Math.random() * 90000) + 10000}`,
            ort: 'k6-Stadt',
        },
    };

    const response = http.post(restUrl, JSON.stringify(hochschule), {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });

    expect(response.status).toBe(201);
    expect(response.headers['Location']).toBeTruthy();
    sleep(1);
}

export function queryHochschule() {
    const id = ids[Math.floor(Math.random() * ids.length)];
    const body = {
        query: `
            {
                hochschule(id: "${id}") {
                    version
                    name
                    homepage
                    adresse { plz ort }
                    studenten { vorname nachname }
                }
            }
        `,
    };

    const response = http.post(graphqlUrl, JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json' },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}

export function queryHochschulen() {
    const name = namen[Math.floor(Math.random() * namen.length)];
    const body = {
        query: `
            {
                hochschulen(suchparameter: { name: "${name}" }) {
                    name
                    homepage
                    adresse { plz ort }
                }
            }
        `,
    };

    const response = http.post(graphqlUrl, JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json' },
    });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
}
