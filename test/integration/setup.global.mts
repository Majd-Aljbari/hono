import { baseURL } from './constants.mts';
import process from 'node:process';

const origEmitWarning = process.emitWarning;
(process as unknown as { emitWarning: (warning: string | Error) => void }).emitWarning = (
    warning: string | Error,
) => {
    const msg = typeof warning === 'string' ? warning : warning.message;
    if (!msg.includes('NODE_TLS_REJECT_UNAUTHORIZED')) {
        origEmitWarning(warning as string);
    }
};

export const setup = async () => {
    process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';

    const response = await fetch(`${baseURL}/health/liveness`);
    if (response.status !== 200) {
        throw new Error(
            `Server ist nicht erreichbar unter ${baseURL} (Status ${response.status}). Bitte zuerst starten.`,
        );
    }
    console.log(`\nIntegrationstests: Server erreichbar unter ${baseURL}`);
};
