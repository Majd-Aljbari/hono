import { type Context, Hono } from 'hono';
import { createSchema, createYoga } from 'graphql-yoga';
import { mutationResolvers } from './mutation-handler.mts';
import { queryResolvers } from './query-handler.mts';
import { typeDefs } from './schema.mts';

const schema = createSchema({
    typeDefs,
    resolvers: {
        Query: queryResolvers,
        Mutation: mutationResolvers,
    },
});

const yoga = createYoga({
    schema,
    graphqlEndpoint: '/graphql',
    landingPage: false,
});

export const graphqlApp = new Hono();

// graphqlApp.all('/', async (ctx: Context) =>
//     await yoga.fetch(ctx.req.raw)
// );

graphqlApp.all('/', (ctx: Context) => yoga.fetch(ctx.req.raw));
