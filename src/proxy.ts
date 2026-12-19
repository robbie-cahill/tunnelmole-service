import Connection from "./connection";
import HostipWebSocket from "./websocket/host-ip-websocket";

export default class Proxy {
    private static instance : Proxy;

    // @todo: see if any cleanup is needed i.e. when clients disconnect
    connections : Connection[] = [];

    findConnectionByClientId(clientId : string) : Connection|undefined {
        const connection : Connection|undefined = this.connections.find(candidate => candidate.clientId === clientId);
        return connection;
    }

    findConnectionsByClientIdAndIpAddress(clientId: string, ipAddress: string): Connection[] {
        return this.connections.filter((candidate: Connection) => candidate.clientId === clientId || candidate.ipAddress === ipAddress);
    }

    findConnectionByHostname(hostname : string) : Connection|undefined {
        const connection : Connection|undefined = this.connections.find(candidate => candidate.hostname === hostname);
        return connection;
    }

    addConnection(hostname: string, websocket: HostipWebSocket, clientId: string, apiKey: string, ipAddress: string): void {
        Object.assign(websocket, { tunnelmoleClientId: clientId });

        const connection : Connection = {
            hostname,
            clientId,
            ipAddress,
            apiKey,
            websocket
        };

        this.connections.push(connection);
    }

    deleteConnection(clientId: string): void {
        for (let i = 0; i < this.connections.length; i++) {
            const connection = this.connections[i];

            if (connection.clientId === clientId) {
                this.connections.splice(i, 1);
            }
        }
    }

    listConnections(): Connection[] {
        return this.connections;
    }

    replaceWebsocket(hostname : string, websocket: HostipWebSocket) : void {
        const connection = this.findConnectionByHostname(hostname);
        if (connection === undefined) {
            return;
        }

        connection.websocket.close(); // clean up existing connection
        connection.websocket = websocket; // overwrite connection
    }

    public static getInstance(): Proxy {
        if (!Proxy.instance) {
            Proxy.instance = new Proxy();
        }

        return Proxy.instance;
    }
}
