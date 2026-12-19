export default function parseJson(body: Buffer): unknown {
    return JSON.parse(body.toString()) as unknown;
}
