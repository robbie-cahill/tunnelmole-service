type HeaderValue = string | string[] | undefined;
type HeaderMap = Record<string, HeaderValue>;

// Headers that apply to a single hop and must not be forwarded by a proxy.
const HOP_BY_HOP_HEADERS = new Set([
    'connection',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'proxy-connection',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade'
]);

// The receiving HTTP stack generates its own message framing for the body it sends.
const FRAMING_HEADERS = new Set([
    'content-length'
]);

const getConnectionTokens = (headers: HeaderMap): Set<string> => {
    const connectionHeaderValue = Object.entries(headers)
        .filter(([name]) => name.toLowerCase() === 'connection')
        .map(([, value]) => Array.isArray(value) ? value.join(',') : value ?? '')
        .join(',');

    return new Set(
        connectionHeaderValue
            .split(',')
            .map(token => token.trim().toLowerCase())
            .filter(token => token !== '')
    );
}

const sanitizeForwardedHeaders = (headers: HeaderMap): HeaderMap => {
    const connectionTokens = getConnectionTokens(headers);
    const sanitizedHeaders: HeaderMap = {};

    for (const [name, value] of Object.entries(headers)) {
        if (value === undefined) {
            continue;
        }

        const normalizedName = name.toLowerCase();

        if (
            HOP_BY_HOP_HEADERS.has(normalizedName) ||
            FRAMING_HEADERS.has(normalizedName) ||
            connectionTokens.has(normalizedName)
        ) {
            continue;
        }

        sanitizedHeaders[name] = value;
    }

    return sanitizedHeaders;
}

export default sanitizeForwardedHeaders;
export { sanitizeForwardedHeaders };
export type { HeaderMap, HeaderValue };
