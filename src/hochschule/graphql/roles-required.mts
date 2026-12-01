// oxlint-disable sort-imports
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getConfig } from '../../config/config.mts';
import { getLogger } from '../../logger/logger.mts';
import { GraphQLError } from 'graphql';
import { JOSEError, JWTClaimValidationFailed } from 'jose/errors';
import { type YogaInitialContext } from 'graphql-yoga';

const logger = getLogger('graphql/roles-required');

export type Rolle = 'admin' | 'user';

const BEARER_PREFIX = 'Bearer ';
const BEARER_PREFIX_LENGTH = 7;

const config = await getConfig();
const { audience, clientId, host, https, port, realm } = config.keycloak;
const schema = https ? 'https' : 'http';
const issuer = `${schema}://${host}:${port}/realms/${realm}`;
const jwksUri = `${issuer}/protocol/openid-connect/certs`;
const jwks = createRemoteJWKSet(new URL(jwksUri));
const algorithms = ['RS256'];

const getToken = (context: YogaInitialContext): string => {
    const auth = context.request.headers.get('Authorization');
    if (auth === null || !auth.startsWith(BEARER_PREFIX)) {
        throw new GraphQLError('Authorization fehlt im Header', {
            extensions: { code: 'UNAUTHORIZED' },
        });
    }
    const token = auth.slice(BEARER_PREFIX_LENGTH);
    logger.debug('getToken: token=%s', token);
    return token;
};

const verifyToken = async (token: string) => {
    try {
        return await jwtVerify(token, jwks, {
            issuer,
            audience,
            algorithms,
        });
    } catch (err) {
        logger.debug('verifyToken: err=%o', err as object);
        if (err instanceof JWTClaimValidationFailed) {
            throw new GraphQLError('Fehler bei Validierung von Claim', {
                extensions: { code: 'UNAUTHORIZED' },
            });
        }
        if (err instanceof JOSEError) {
            throw new GraphQLError('Token nicht (mehr) gueltig', {
                extensions: { code: 'UNAUTHORIZED' },
            });
        }
        throw new GraphQLError('Interner Fehler bei der Token-Pruefung', {
            extensions: { code: 'INTERNAL_SERVER_ERROR' },
        });
    }
};

type KeycloakPayload = {
    readonly resource_access?: Readonly<Record<string, { readonly roles?: readonly string[] }>>;
};

const getRollen = (payload: unknown): readonly string[] => {
    const typedPayload = payload as KeycloakPayload | undefined;
    const roles = typedPayload?.resource_access?.[clientId]?.roles;
    if (!Array.isArray(roles)) {
        throw new GraphQLError('Keine Rolle im Token enthalten', {
            extensions: { code: 'FORBIDDEN' },
        });
    }
    logger.debug('getRollen: roles=%o', roles);
    return roles;
};

/**
 * Prüft im GraphQL-Resolver, ob ein gültiges Keycloak-JWT vorliegt und
 * mindestens eine der geforderten Rollen enthält.
 */
export const checkRolesRequired = async (
    context: YogaInitialContext,
    ...roles: readonly Rolle[]
): Promise<void> => {
    const token = getToken(context);
    const { payload } = await verifyToken(token);
    const vorhandenRollen = getRollen(payload);

    const hatRolle = roles.some((role) => vorhandenRollen.includes(role));
    if (!hatRolle) {
        throw new GraphQLError('Erforderliche Rolle nicht vorhanden', {
            extensions: { code: 'FORBIDDEN' },
        });
    }
};
