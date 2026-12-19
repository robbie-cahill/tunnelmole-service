import WebSocket from 'ws';
import InitialiseMessage from '../messages/initialise-message';

export default async function genericMessageHandlerTemplate(message: InitialiseMessage, _websocket: WebSocket): Promise<void> {
    await Promise.resolve();
    console.warn('Received message');
    console.warn(message);
}
