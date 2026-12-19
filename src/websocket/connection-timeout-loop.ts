import moment from "moment";
import { TWELVE_HOURS_IN_SECONDS } from "../../constants";
import ClientMessage from "../messages/client-message";
import config from "../../config";
import HostipWebSocket from "./host-ip-websocket";

const DEFAULT_TIMEOUT_CHECK_FREQUENCY_MS = 45000;

interface ClientCollection {
    forEach(callback: (websocket: HostipWebSocket) => void): void;
}

/**
 * Prevent the websocket default timeout of 60 seconds and manage the timeout ourselves
 * 
 * @param clients 
 * @returns 
 */
const connectionTimeoutLoop = (clients: ClientCollection): NodeJS.Timeout => {
    return setInterval(() => {
        clients.forEach((websocket: HostipWebSocket) => {
            const now = moment().unix();
            
            // Tunnelmole connection timeout - set from config, or default to 12 hours
            const timeout = config.runtime.connectionTimeout ?? TWELVE_HOURS_IN_SECONDS;
            const connectionExpiry = websocket.connectionStart + timeout;

            if (now > connectionExpiry) {
                console.warn(`Connection timeout of ${timeout} seconds has passed, terminating connection`);
                const message: ClientMessage = {
                    type: "clientMessage",
                    logLevel: "error",
                    message: "Your Tunnelmole connection has timed out. The current timeout is 12 hours"
                }

                websocket.sendMessage(message);

                websocket.terminate(); return;
            }

            const noop = (): void => {
                // Client will send back pong automatically as per the Websocket spec
            };

            websocket.ping(noop);
        });
    }, config.runtime.timeoutCheckFrequency ?? DEFAULT_TIMEOUT_CHECK_FREQUENCY_MS); // per config, or default to 45 seconds
}

export { connectionTimeoutLoop };
export type { ClientCollection };
