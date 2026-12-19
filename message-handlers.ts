/**
 * Websocket message handlers for different message types
 * Like app.ts for express, but with handlers for different message types instead of URLs
 */
import initialise from "./src/message-handlers/initialise";
import InitialiseMessage from "./src/messages/initialise-message";
import HostipWebSocket from "./src/websocket/host-ip-websocket";

type MessageHandler = (message: InitialiseMessage, websocket: HostipWebSocket) => Promise<unknown>;

const MESSAGE_HANDLERS: Partial<Record<string, MessageHandler>> = {
    initialise
}

export { MESSAGE_HANDLERS };
export type { MessageHandler };
