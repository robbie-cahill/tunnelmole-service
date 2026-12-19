import { HeaderMap } from "../http/sanitize-forwarded-headers";

export default interface ForwardedResponseMessage
{
    type: "forwardedResponse",
    requestId: string,
    url: string,
    statusCode: number,
    headers: HeaderMap,
    body: string // Base64 encoded
}
