// import { GraphQLError } from 'graphql';
// import { HochschuleNotFoundError } from '../service/errors.mts';
// import { HochschuleService } from '../service/hochschule-service.mts';
// import { type SuchparameterProps } from '../repository/suchparameter.mts';
// import { type YogaInitialContext } from 'graphql-yoga';
// import { checkRolesRequired } from './roles-required.mts';
// import { getLogger } from '../../logger/logger.mts';

// const logger = getLogger('graphql-query-handler');
// const service = new HochschuleService();

// export const queryResolvers = {
//     hochschule: async (
//         _parent: unknown,
//         args: { readonly id: string },
//         context: YogaInitialContext,
//     ) => {
//         await checkRolesRequired(context, 'admin', 'user');
//         logger.debug('Query hochschule: id=%s', args.id);

//         const id = Number.parseInt(args.id, 10);
//         if (Number.isNaN(id) || String(id) !== args.id) {
//             throw new GraphQLError(`Ungueltige ID: ${args.id}`, {
//                 extensions: { code: 'BAD_USER_INPUT' },
//             });
//         }

//         const hochschule = await service.findById(id);
//         if (hochschule === undefined) {
//             const error = new HochschuleNotFoundError(id);
//             throw new GraphQLError(error.message, {
//                 extensions: { code: 'NOT_FOUND' },
//             });
//         }

//         return {
//             id: String(hochschule.id),
//             version: hochschule.version ?? 0,
//             name: hochschule.name,
//             homepage: hochschule.homepage ?? null,
//             adresse: hochschule.adresseTable ?? null,
//             studenten: hochschule.studentTable ?? [],
//         };
//     },

//     hochschulen: async (
//         _parent: unknown,
//         args: { readonly suchparameter?: SuchparameterProps | undefined },
//         context: YogaInitialContext,
//     ) => {
//         await checkRolesRequired(context, 'admin', 'user');
//         const suchparameter = args.suchparameter ?? {};
//         logger.debug('Query hochschulen: suchparameter=%o', suchparameter);

//         const rows = await service.find(suchparameter);
//         return rows.map((row) => {
//             return {
//                 id: String(row.hochschule.id),
//                 version: row.hochschule.version ?? 0,
//                 name: row.hochschule.name,
//                 homepage: row.hochschule.homepage ?? null,
//                 adresse: row.adresse ?? null,
//                 studenten: [],
//             };
//         });
//     },
// };
import { GraphQLError } from 'graphql';
import { HochschuleNotFoundError } from '../service/errors.mts';
import { HochschuleService } from '../service/hochschule-service.mts';
import { type SuchparameterProps } from '../repository/suchparameter.mts';
import { type YogaInitialContext } from 'graphql-yoga';
import { checkRolesRequired } from './roles-required.mts';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('graphql-query-handler');
const service = new HochschuleService();

export const queryResolvers = {
    hochschule: async (
        _parent: unknown,
        args: { readonly id: string },
        context: YogaInitialContext,
    ) => {
        await checkRolesRequired(context, 'admin', 'user');
        logger.debug('Query hochschule: id=%s', args.id);

        const id = Number.parseInt(args.id, 10);
        if (Number.isNaN(id) || String(id) !== args.id) {
            throw new GraphQLError(`Ungueltige ID: ${args.id}`, {
                extensions: { code: 'BAD_USER_INPUT' },
            });
        }

        try {
            const hochschule = await service.findById(id);
            return {
                id: String(hochschule.id),
                version: hochschule.version,
                name: hochschule.name,
                homepage: hochschule.homepage,
                adresse: hochschule.adresse ?? null,
                studenten: hochschule.studenten ?? [],
            };
        } catch (error) {
            if (error instanceof HochschuleNotFoundError) {
                throw new GraphQLError(error.message, {
                    extensions: { code: 'NOT_FOUND' },
                });
            }
            throw error;
        }
    },

    hochschulen: async (
        _parent: unknown,
        args: { readonly suchparameter?: SuchparameterProps | undefined },
        context: YogaInitialContext,
    ) => {
        await checkRolesRequired(context, 'admin', 'user');
        const suchparameter = args.suchparameter ?? {};
        logger.debug('Query hochschulen: suchparameter=%o', suchparameter);

        const hochschulen = await service.find(suchparameter);
        return hochschulen.map((hochschule) => {
            return {
                id: String(hochschule.id),
                version: hochschule.version,
                name: hochschule.name,
                homepage: hochschule.homepage,
                adresse: hochschule.adresse ?? null,
                studenten: hochschule.studenten ?? [],
            };
        });
    },
};
