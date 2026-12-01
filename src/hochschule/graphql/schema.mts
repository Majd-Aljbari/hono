export const typeDefs = /* GraphQL */ `
    type Adresse {
        id: ID!
        strasse: String!
        hausnummer: String!
        plz: String!
        ort: String!
    }

    type Student {
        id: ID!
        matrikelnummer: String!
        vorname: String!
        nachname: String!
        email: String!
    }

    type Hochschule {
        id: ID!
        version: Int!
        name: String!
        homepage: String
        adresse: Adresse
        studenten: [Student!]
    }

    input SuchparameterInput {
        name: String
        ort: String
        plz: String
    }

    input AdresseInput {
        strasse: String!
        hausnummer: String!
        plz: String!
        ort: String!
    }

    input StudentInput {
        matrikelnummer: String!
        vorname: String!
        nachname: String!
        email: String!
    }

    input CreateHochschuleInput {
        name: String!
        homepage: String
        adresse: AdresseInput!
        studenten: [StudentInput!]
    }

    input UpdateHochschuleInput {
        name: String!
        homepage: String
    }

    type Query {
        hochschule(id: ID!): Hochschule
        hochschulen(suchparameter: SuchparameterInput): [Hochschule!]!
    }

    type Mutation {
        createHochschule(input: CreateHochschuleInput!): ID!
        updateHochschule(id: ID!, version: Int!, input: UpdateHochschuleInput!): Int!
        deleteHochschule(id: ID!): Boolean!
    }
`;
