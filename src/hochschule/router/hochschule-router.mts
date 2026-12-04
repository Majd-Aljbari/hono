// oxlint-disable no-magic-numbers, max-lines-per-function
import { type Context, Hono } from 'hono';
import { HochschuleService } from '../service/hochschule-service.mts';
import { Pageable } from '../repository/pageable.mts';
import { Suchparameter } from '../repository/suchparameter.mts';
import { getLogger } from '../../logger/logger.mts';
import { rolesRequired } from '../../security/roles-required.mts';

const logger = getLogger('hochschule-router', 'file');
const service = new HochschuleService();

export const hochschuleRouter = new Hono();

hochschuleRouter.get('/:id', rolesRequired('admin', 'user'), async (c: Context) => {
    const idParam = c.req.param('id') ?? '';
    logger.debug('GET /:id: id=%s', idParam);

    const id = Number.parseInt(idParam, 10);
    if (Number.isNaN(id) || String(id) !== idParam) {
        return c.json(
            {
                type: 'https://httpstatuses.com/400',
                title: 'Bad Request',
                status: 400,
                detail: `Ungueltige ID: ${idParam}`,
            },
            400,
        );
    }

    const ifNoneMatch = c.req.header('If-None-Match');
    if (ifNoneMatch !== undefined && !/^"\d+"$/u.test(ifNoneMatch)) {
        return c.json(
            {
                type: 'https://httpstatuses.com/422',
                title: 'Unprocessable Content',
                status: 422,
                detail: `Ungueltiger If-None-Match Header: ${ifNoneMatch}`,
            },
            422,
        );
    }

    const hochschule = await service.findById(id);
    if (hochschule === undefined) {
        return c.json(
            {
                type: 'https://httpstatuses.com/404',
                title: 'Not Found',
                status: 404,
                detail: `Keine Hochschule mit ID ${id} gefunden.`,
            },
            404,
        );
    }

    const version = hochschule.version ?? 0;
    const etag = `"${version}"`;
    if (ifNoneMatch === etag) {
        return c.body(null, 304);
    }

    c.header('ETag', etag);
    return c.json(hochschule, 200);
});

hochschuleRouter.get('/', rolesRequired('admin', 'user'), async (c: Context) => {
    const queries = c.req.query();
    logger.debug('GET /: query=%o', queries);

    const suchparameter = new Suchparameter({
        name: queries['name'],
        ort: queries['ort'],
        plz: queries['plz'],
    });
    const pageable = new Pageable({
        number: queries['page'],
        size: queries['size'],
    });

    const hochschulen = await service.find(suchparameter, pageable);
    if (hochschulen.length === 0) {
        return c.json(
            {
                type: 'https://httpstatuses.com/404',
                title: 'Not Found',
                status: 404,
                detail: 'Keine Hochschulen gefunden.',
            },
            404,
        );
    }

    return c.json(hochschulen, 200);
});

hochschuleRouter.on('QUERY', '/', rolesRequired('admin', 'user'), async (c: Context) => {
    logger.debug('QUERY /');

    let body: Record<string, unknown> = {};
    const rawText = await c.req.text();
    if (rawText.trim().length > 0) {
        let parsed: unknown;
        try {
            parsed = JSON.parse(rawText);
        } catch {
            return c.json(
                {
                    type: 'https://httpstatuses.com/400',
                    title: 'Bad Request',
                    status: 400,
                    detail: 'Ungueltiges JSON im Request-Body.',
                },
                400,
            );
        }
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return c.json(
                {
                    type: 'https://httpstatuses.com/400',
                    title: 'Bad Request',
                    status: 400,
                    detail: 'Request-Body muss ein JSON-Objekt sein.',
                },
                400,
            );
        }
        body = parsed as Record<string, unknown>;
    }

    const suchparameter = new Suchparameter({
        name: typeof body['name'] === 'string' ? body['name'] : undefined,
        ort: typeof body['ort'] === 'string' ? body['ort'] : undefined,
        plz: typeof body['plz'] === 'string' ? body['plz'] : undefined,
    });
    // const pageable = new Pageable({
    //     number: c.req.query('page'),
    //     size: c.req.query('size'),
    // });
    const pageable = new Pageable({
        number:
            typeof body['page'] === 'string' || typeof body['page'] === 'number'
                ? body['page']
                : c.req.query('page'),
        size:
            typeof body['size'] === 'string' || typeof body['size'] === 'number'
                ? body['size']
                : c.req.query('size'),
    });

    const hochschulen = await service.find(suchparameter, pageable);
    if (hochschulen.length === 0) {
        return c.json(
            {
                type: 'https://httpstatuses.com/404',
                title: 'Not Found',
                status: 404,
                detail: 'Keine Hochschulen gefunden.',
            },
            404,
        );
    }

    return c.json(hochschulen, 200);
});
