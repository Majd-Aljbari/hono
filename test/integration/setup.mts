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
