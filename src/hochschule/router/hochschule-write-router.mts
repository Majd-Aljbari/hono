import { type Context, Hono } from 'hono';
import {
    hochschuleCreateSchema,
    hochschuleUpdateSchema,
} from '../validation/hochschule-validation.mts';
import { getLogger } from '../../logger/logger.mts';
// oxlint-disable-next-line sort-imports
import { HochschuleWriteService } from '../service/hochschule-write-service.mts';
import { rolesRequired } from '../../security/roles-required.mts';

export const hochschuleWriteRouter = new Hono();

const logger = getLogger('hochschule-write-router');
const writeService = new HochschuleWriteService();

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;
const HTTP_BAD_REQUEST = 400;

const parseId = (idParam: string | undefined): number | undefined => {
    if (idParam === undefined) {
        return undefined;
    }
    const id = Number.parseInt(idParam, 10);
    if (Number.isNaN(id) || id <= 0) {
        return undefined;
    }
    return id;
};

// POST /rest
hochschuleWriteRouter.post('/', rolesRequired('admin', 'user'), async (c: Context) => {
    const rawBody: unknown = await c.req.json();
    const input = hochschuleCreateSchema.parse(rawBody);
    logger.debug('POST /: input=%o', input);

    const id = await writeService.create(input);
    c.header('Location', `${c.req.path}/${id}`);
    return c.body(null, HTTP_CREATED);
});

// PUT /rest/:id
hochschuleWriteRouter.put('/:id', rolesRequired('admin', 'user'), async (c: Context) => {
    const idParam = c.req.param('id');
    const id = parseId(idParam);
    if (id === undefined) {
        return c.json({ detail: `Ungueltige ID: ${idParam ?? 'fehlt'}` }, HTTP_BAD_REQUEST);
    }

    const version = c.req.header('If-Match');
    const rawBody: unknown = await c.req.json();
    const data = hochschuleUpdateSchema.parse(rawBody);
    logger.debug('PUT /:id: id=%d, version=%s, data=%o', id, version, data);

    const neueVersion = await writeService.update({ id, version, data });
    c.header('ETag', `"${neueVersion}"`);
    return c.body(null, HTTP_NO_CONTENT);
});

// DELETE /rest/:id
hochschuleWriteRouter.delete('/:id', rolesRequired('admin'), async (c: Context) => {
    const idParam = c.req.param('id');
    const id = parseId(idParam);
    if (id === undefined) {
        return c.json({ detail: `Ungueltige ID: ${idParam ?? 'fehlt'}` }, HTTP_BAD_REQUEST);
    }

    await writeService.delete(id);
    return c.body(null, HTTP_NO_CONTENT);
});
