import { Request, Response } from "express";
import Proxy from "../proxy";
import Connection from "../connection";
import ForwardedRequestMessage from "../messages/forwarded-request-message";
import ForwardedResponseMessage from "../messages/forwarded-response-message";
import { nanoid } from 'nanoid';
import { logResponse } from "../logging/log-response";
import sanitizeForwardedHeaders, { HeaderMap } from "../http/sanitize-forwarded-headers";
import capitalize from 'capitalize';

const tenMinutesInMilliseconds = 300000;

const buildForwardedRequest = (
    request: Request,
    requestId: string,
    headers: HeaderMap
): ForwardedRequestMessage => {
    const rawBody = request.body as Buffer;

    // Get the request body, wether binary or text as a base64 string for trouble-free transmission over the WebSocket connection
    // Unless its just an empty object, then set it to an empty string
    const body = JSON.stringify(rawBody) === JSON.stringify({}) ? '' : rawBody.toString('base64');

    return {
        requestId,
        type: "forwardedRequest",
        url : request.originalUrl,
        method : request.method,
        headers,
        body
    };
};

const forwardRequestHeaders = (headers: HeaderMap): HeaderMap => {
    const forwardedHeaders: HeaderMap = {};
    const sanitizedRequestHeaders = sanitizeForwardedHeaders(headers);

    for (const [key, value] of Object.entries(sanitizedRequestHeaders)) {
        forwardedHeaders[capitalize.words(key)] = value;
    }

    return forwardedHeaders;
};

const applyResponseHeaders = (response: Response, headers: HeaderMap): void => {
    const sanitizedResponseHeaders = sanitizeForwardedHeaders(headers);

    for (const [name, value] of Object.entries(sanitizedResponseHeaders)) {
        response.header(capitalize.words(name), value);
    }
};

const handleForwardedResponse = (
    forwardedResponseMessage: ForwardedResponseMessage,
    response: Response,
    connection: Connection
): void => {
    if (forwardedResponseMessage.type !== 'forwardedResponse') {
        return;
    }

    const responseBody = Buffer.from(forwardedResponseMessage.body, 'base64');
    response.status(forwardedResponseMessage.statusCode);
    applyResponseHeaders(response, forwardedResponseMessage.headers);
    response.header('X-Forwarded-For', connection.websocket.ipAddress);
    response.send(responseBody);
};

const handleRequest = function(request : Request, response : Response): void {
    const proxy = Proxy.getInstance();
    const url = new URL(`https://${request.headers.host}`);
    const hostname = url.hostname;
    const requestId = nanoid();
    const connection : Connection | undefined = proxy.findConnectionByHostname(hostname);

    if (typeof connection === 'undefined') {
        response.status(404);
        response.send(`No matching tunnelmole domain for ${hostname}`);
        return;
    }

    const headers = forwardRequestHeaders(request.headers);
    const forwardedRequest = buildForwardedRequest(request, requestId, headers);
    connection.websocket.sendMessage(forwardedRequest);

    // In theory, node will clean up this handler when there are no more references to it
    // If it doesn't find a way to destroy it manually after setTimeout()
    const forwardedResponseHandler = (text: string): void => {
        try {
            const forwardedResponseMessage = JSON.parse(text) as ForwardedResponseMessage;
            logResponse(forwardedResponseMessage, hostname); // Log if debug logging is enabled

            // Bail if this handler is not for the request that created it
            if (forwardedResponseMessage.requestId !== requestId) {
                return;
            }

            handleForwardedResponse(forwardedResponseMessage, response, connection);

            // Now that this listener has served its purpose, remove it
            connection.websocket.removeListener('message', forwardedResponseHandler);
        } catch (error) {
            // Log errors and remove listener
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error(`Caught error in forwardedResponseHandler for request id ${requestId}:${errorMessage}`);
            console.error(error);
            connection.websocket.removeListener('message', forwardedResponseHandler);
        }
    };

    // Set a new message listener on the clients websocket connection to handle the response
    connection.websocket.on('message', forwardedResponseHandler);

    // Remove the listener automatically after 10 minutes, if its not already gone
    setTimeout(() => {
        connection.websocket.removeListener('message', forwardedResponseHandler);
    }, tenMinutesInMilliseconds);
}

export default handleRequest;
