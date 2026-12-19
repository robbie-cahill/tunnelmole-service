import HostipWebSocket from './websocket/host-ip-websocket';

export default interface Connection
{
    hostname: string;
    clientId: string;
    ipAddress: string;
    apiKey: string;
    websocket: HostipWebSocket;
}
