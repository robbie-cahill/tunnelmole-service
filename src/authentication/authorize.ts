import fs from 'fs';
import { ROOT_DIR } from '../../constants';
import HostipWebSocket from '../websocket/host-ip-websocket';
import InitialiseMessage from '../messages/initialise-message';
import InvalidSubscriptionMessage from '../messages/invalid-subscription-message';

interface ApiKeyRecord {
    apiKey: string;
}

const authorize = async (message: InitialiseMessage, websocket: HostipWebSocket, _randomSubdomain: string): Promise<boolean> => {
    const { apiKey } = message;
    const apiKeys = JSON.parse((await fs.promises.readFile(`${ROOT_DIR}/src/authentication/apiKeys.json`)).toString()) as ApiKeyRecord[];

    const apiKeyRecord = apiKeys.find((record) => {
        return record.apiKey === apiKey;
    });

    if (process.env.LOG_CONNECTION_INFO) {
        console.warn(JSON.stringify(message.connectionInfo));
    }

    // No API key record. Send back a message, close the connection and return false 
    if (typeof apiKeyRecord === 'undefined') {
        const invalidSubscriptionMessage : InvalidSubscriptionMessage = {
            type: "invalidSubscription",
            apiKey: apiKey ?? null
        }

        websocket.sendMessage(invalidSubscriptionMessage);
        websocket.close();
        return false;
    }

    return true;
}

export {
    authorize
}
