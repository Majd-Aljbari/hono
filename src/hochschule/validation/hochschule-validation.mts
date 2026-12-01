import { z } from 'zod';

const number = 255;
const number2 = 100;
const number3 = 2;
const number4 = 50;
const number5 = 20;

export const adresseSchema = z.object({
    strasse: z.string().min(1).max(number),
    hausnummer: z.string().min(1).max(number5),
    // oxlint-disable-next-line require-unicode-regexp
    plz: z.string().regex(/^\d{5}$/, 'PLZ muss genau 5 Ziffern enthalten'),
    ort: z.string().min(1).max(number),
});

export const studentSchema = z.object({
    matrikelnummer: z.string().min(1).max(number4),
    vorname: z.string().min(1).max(number2),
    nachname: z.string().min(1).max(number2),
    email: z.string().email(),
});

export const hochschuleCreateSchema = z.object({
    name: z.string().min(number3).max(number),
    homepage: z.string().url().optional(),
    adresse: adresseSchema,
    studenten: z.array(studentSchema).optional(),
});

export const hochschuleUpdateSchema = z.object({
    name: z.string().min(number3).max(number),
    homepage: z.string().url().nullable().optional(),
});

export type HochschuleCreateInput = z.infer<typeof hochschuleCreateSchema>;
export type HochschuleUpdateInput = z.infer<typeof hochschuleUpdateSchema>;
