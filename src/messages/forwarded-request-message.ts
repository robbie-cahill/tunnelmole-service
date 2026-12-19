import { HeaderMap } from "../http/sanitize-forwarded-headers";

export default interface ForwardedRequestMessage
{
    type: string,
    requestId: string,
    url: string,
    method: string,
    headers: HeaderMap,
    body: string, // Will always be base64 encoded from a Buffer
}
