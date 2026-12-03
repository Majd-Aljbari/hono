/* oxlint-disable import/max-dependencies */
import { type Context, Hono, type Next } from 'hono';
import { ForbiddenError, UnauthorizedError } from './security/errors.mts';
import {
    HochschuleNameExistsError,
    HochschuleNotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from './hochschule/service/errors.mts';
import {
    createProblemDetails,
    forbidden,
    preconditionFailed,
    unauthorized,
    unprocessableContent,
} from './problem-details.mts';
import { type ZodError } from 'zod';
import { router as authRouter } from './security/auth-router.mts';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { corsOptions } from './config/cors-options.mts';
import { defineMiddleware } from 'hono/factory';
import { router as devRouter } from './config/dev/dev-router.mts';
import { getConfig } from './config/config.mts';
import { getLogger } from './logger/logger.mts';
import { graphqlApp } from './hochschule/graphql/graphql-app.mts';
import { router as healthRouter } from './admin/health-router.mts';
import { hochschuleRouter } from './hochschule/router/hochschule-router.mts';
import { hochschuleWriteRouter } from './hochschule/router/hochschule-write-router.mts';
import { paths } from './config/paths.mts';
import { router as prometheusRouter } from './monitoring/prometheus-router.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';
import { secureHeaders } from 'hono/secure-headers';
import { showRoutes } from 'hono/dev';
import { trackMetrics } from './monitoring/prometheus-metrics.mts';
import { trimTrailingSlash } from 'hono/trailing-slash';

/**
 * Web-Applikation mit Hono.
 * TODO: GraphQL ergaenzen.
 */
export const app = new Hono();

const logger = getLogger('app');

// Globale Middleware muss vor den Routen registriert werden
const securityHeaders = defineMiddleware(async (c: Context, next: Next) => {
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'SAMEORIGIN');
    return await next();
});

app.use(trimTrailingSlash());
app.use(secureHeaders(), cors(corsOptions), securityHeaders);
app.use(trackMetrics);

if (logger.isLevelEnabled('debug')) {
    app.use(responseTime, requestLogger);
}

// Routen
app.route(paths.rest, hochschuleRouter);
app.route(paths.rest, hochschuleWriteRouter);
app.route(paths.health, healthRouter);
app.route(paths.auth, authRouter);
app.route('/prometheus', prometheusRouter);
app.route('/graphql', graphqlApp);

const config = await getConfig();
const { nodeEnv } = config.server;
if (nodeEnv === 'development' || nodeEnv === 'test') {
    app.route(paths.dev, devRouter);
}

if (logger.isLevelEnabled('debug')) {
    showRoutes(app, { verbose: true });
}

// Error Handler
// oxlint-disable-next-line promise/prefer-await-to-callbacks
app.onError((error, c) => {
    const HTTP_NOT_FOUND = 404;

    if (error.name === 'ZodError') {
        return createProblemDetails(c, unprocessableContent, (error as ZodError).issues);
    }

    if (error instanceof HochschuleNotFoundError) {
        return c.body(null, HTTP_NOT_FOUND);
    }

    if (error instanceof HochschuleNameExistsError) {
        return createProblemDetails(c, unprocessableContent, error.message);
    }

    if (error instanceof VersionInvalidError || error instanceof VersionOutdatedError) {
        return createProblemDetails(c, preconditionFailed, error.message);
    }

    if (error instanceof UnauthorizedError) {
        return createProblemDetails(c, unauthorized, error.message);
    }

    if (error instanceof ForbiddenError) {
        return createProblemDetails(c, forbidden, error.message);
    }

    logger.error('Interner Fehler: %o', error);
    return c.body('Interner Fehler', 500);
});
