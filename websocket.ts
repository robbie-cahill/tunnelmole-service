import { MESSAGE_HANDLERS } from './message-handlers';
import HostipWebSocket from './src/websocket/host-ip-websocket';
import log from './src/logging/log';
import moment from 'moment';
import Proxy from './src/proxy';
import { IncomingMessage } from 'http';
import InitialiseMessage from './src/messages/initialise-message';

const DYNAMICALLY_HANDLED_MESSAGE_TYPES = [
    'forwardedResponse'
];

const getClientIpAddress = (request: IncomingMessage): string => {
    const forwardedFor = request.headers['x-forwarded-for'];

    if (Array.isArray(forwardedFor)) {
        return forwardedFor[0] ?? '127.0.0.1';
    }

    return forwardedFor ?? '127.0.0.1';
};

const handleMessage = (text: string, clientWebsocket: HostipWebSocket): void => {
    try {
        const message = JSON.parse(text) as InitialiseMessage;

        if (typeof message.type !== 'string') {
            console.error("Invalid message, type is missing or invalid");
            return;
        }

        // Skip any messages that are handled dynamically using other explicitly defined 'message' callbacks
        // Example: forwardedResponse handler in handleRequest that is set dynamically for every request
        if (DYNAMICALLY_HANDLED_MESSAGE_TYPES.includes(message.type)) {
            return;
        }

        const handler = MESSAGE_HANDLERS[message.type];
        if (typeof handler !== 'function') {
            console.error(`Handler not found for message type ${message.type}`);
            return;
        }

        void handler(message, clientWebsocket);
    } catch (error) {
        console.error("Caught error when processing websocket message");
        console.error(error);
    }
};

const logMessage = (text: string): void => {
    try {
        const message = JSON.parse(text) as { type?: unknown };
        log(`${Date.now()} Received ${String(message.type)} message:`, "info");
        log(message, 'info');
    } catch (error) {
        console.error("Caught error when logging websocket message for debug mode");
        console.error(error);
    }
};

const handleClose = (clientWebsocket: HostipWebSocket, code: number, reason: string): void => {
    try {
        clientWebsocket.terminate();

        const proxy = Proxy.getInstance();

        proxy.deleteConnection(clientWebsocket.tunnelmoleClientId);

        console.warn(`Connection Closed. Code: ${code} Reason: ${reason}`);
    } catch (error) {
        console.error("Caught error when closing websocket connection");
        console.error(error);
    }
};

/**
 * Callback to initialise new websocket connections
 */
export default function websocket(clientWebsocket: HostipWebSocket, request: IncomingMessage): void {
    // Hack: Punch in HostipWebsocket sendMessage
    const sendMessage = (object: unknown): void => {
        try {
            const json = JSON.stringify(object);
            clientWebsocket.send(json);
        } catch (error) {
            console.error("Caught error when sending a websocket message to the client");
            console.error(error);
        }
    };

    Object.assign(clientWebsocket, {
        isAlive: true,
        connectionStart: moment().unix(),
        ipAddress: getClientIpAddress(request),
        sendMessage
    });

    /**
     * Find the handler for a message and run it
     **/
    clientWebsocket.on('message', (text: string) => {
        handleMessage(text, clientWebsocket);
    });

    // Log messages if debug is enabled
    clientWebsocket.on('message', (text: string) => {
        logMessage(text);
    });

    clientWebsocket.on('error', (code: number, reason: string) => {
        console.warn(`Caught an error. Error code: ${code} Reason: ${reason}`);
    });

    clientWebsocket.on('close', (code: number, reason: string) => {
        handleClose(clientWebsocket, code, reason);
    });
}
