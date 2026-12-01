import {
    type HochschuleCreateInput,
    type HochschuleUpdateInput,
    hochschuleCreateSchema,
    hochschuleUpdateSchema,
} from '../validation/hochschule-validation.mts';
import {
    HochschuleNameExistsError,
    HochschuleNotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from '../service/errors.mts';
import { checkRolesRequired } from './roles-required.mts';
import { getLogger } from '../../logger/logger.mts';
// oxlint-disable-next-line sort-imports
import { GraphQLError } from 'graphql';
import { HochschuleWriteService } from '../service/hochschule-write-service.mts';
import { type YogaInitialContext } from 'graphql-yoga';
import { ZodError } from 'zod';

const logger = getLogger('graphql-mutation-handler');
const writeService = new HochschuleWriteService();

const handleMutationError = (error: unknown): never => {
    if (error instanceof ZodError) {
        throw new GraphQLError('Validierungsfehler bei den Eingabedaten.', {
            extensions: { code: 'BAD_USER_INPUT', issues: error.issues },
        });
    }
    if (error instanceof HochschuleNotFoundError) {
        throw new GraphQLError(error.message, {
            extensions: { code: 'NOT_FOUND' },
        });
    }
    if (error instanceof HochschuleNameExistsError) {
        throw new GraphQLError(error.message, {
            extensions: { code: 'BAD_USER_INPUT' },
        });
    }
    if (error instanceof VersionInvalidError || error instanceof VersionOutdatedError) {
        throw new GraphQLError(error.message, {
            extensions: { code: 'PRECONDITION_FAILED' },
        });
    }
    throw error;
};

export const mutationResolvers = {
    createHochschule: async (
        _parent: unknown,
        args: { readonly input: HochschuleCreateInput },
        context: YogaInitialContext,
    ) => {
        await checkRolesRequired(context, 'admin', 'user');
        logger.debug('Mutation createHochschule: input=%o', args.input);
        try {
            const parsed = hochschuleCreateSchema.parse(args.input);
            return await writeService.create(parsed);
        } catch (error) {
            return handleMutationError(error);
        }
    },

    updateHochschule: async (
        _parent: unknown,
        args: {
            readonly id: string;
            readonly version: number;
            readonly input: HochschuleUpdateInput;
        },
        context: YogaInitialContext,
    ) => {
        await checkRolesRequired(context, 'admin', 'user');
        logger.debug('Mutation updateHochschule: id=%s, version=%d', args.id, args.version);
        const id = Number.parseInt(args.id, 10);
        if (Number.isNaN(id) || id <= 0) {
            throw new GraphQLError(`Ungueltige ID: ${args.id}`, {
                extensions: { code: 'BAD_USER_INPUT' },
            });
        }

        try {
            const data = hochschuleUpdateSchema.parse(args.input);
            return await writeService.update({
                id,
                version: String(args.version),
                data,
            });
        } catch (error) {
            return handleMutationError(error);
        }
    },

    deleteHochschule: async (
        _parent: unknown,
        args: { readonly id: string },
        context: YogaInitialContext,
    ) => {
        await checkRolesRequired(context, 'admin');
        logger.debug('Mutation deleteHochschule: id=%s', args.id);
        const id = Number.parseInt(args.id, 10);
        if (Number.isNaN(id) || id <= 0) {
            throw new GraphQLError(`Ungueltige ID: ${args.id}`, {
                extensions: { code: 'BAD_USER_INPUT' },
            });
        }

        return await writeService.delete(id);
    },
};
