import sanitizeForwardedHeaders from './sanitize-forwarded-headers';

describe('sanitizeForwardedHeaders', () => {
    it('strips hop-by-hop headers and framing headers', () => {
        const sanitized = sanitizeForwardedHeaders({
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Length': '1234',
            'Transfer-Encoding': 'chunked',
            'Connection': 'keep-alive',
            'Keep-Alive': 'timeout=5',
            'Proxy-Authenticate': 'Basic',
            'Proxy-Authorization': 'Basic abc',
            'Proxy-Connection': 'keep-alive',
            'TE': 'trailers',
            'Trailer': 'Expires',
            'Upgrade': 'websocket'
        });

        expect(sanitized).toEqual({
            'Content-Type': 'text/html; charset=utf-8'
        });
    });

    it('matches header names case insensitively', () => {
        const sanitized = sanitizeForwardedHeaders({
            'transfer-encoding': 'chunked',
            'CONNECTION': 'close',
            'content-length': '42',
            'X-Custom': 'value'
        });

        expect(sanitized).toEqual({
            'X-Custom': 'value'
        });
    });

    it('strips headers named by the Connection header', () => {
        const sanitized = sanitizeForwardedHeaders({
            'Connection': 'keep-alive, X-Hop-Only, X-Also-Hop',
            'X-Hop-Only': 'remove me',
            'x-also-hop': 'remove me too',
            'X-End-To-End': 'keep me'
        });

        expect(sanitized).toEqual({
            'X-End-To-End': 'keep me'
        });
    });

    it('supports Connection header arrays and multiple comma separated values', () => {
        const sanitized = sanitizeForwardedHeaders({
            'Connection': ['X-One', 'X-Two, X-Three'],
            'X-One': '1',
            'X-Two': '2',
            'X-Three': '3',
            'X-Stay': '4'
        });

        expect(sanitized).toEqual({
            'X-Stay': '4'
        });
    });

    it('preserves multi-value end-to-end headers and drops undefined values', () => {
        const sanitized = sanitizeForwardedHeaders({
            'Set-Cookie': ['a=1', 'b=2'],
            'X-Missing': undefined
        });

        expect(sanitized).toEqual({
            'Set-Cookie': ['a=1', 'b=2']
        });
    });

    it('does not mutate the input headers', () => {
        const headers = {
            'Content-Type': 'text/plain',
            'Transfer-Encoding': 'chunked'
        };

        const sanitized = sanitizeForwardedHeaders(headers);

        expect(sanitized).not.toBe(headers);
        expect(headers['Transfer-Encoding']).toBe('chunked');
    });
});
