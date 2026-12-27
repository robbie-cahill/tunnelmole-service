// This makes Node report Typescript line numbers in the stacktrace for less confusion
import 'source-map-support/register';

// Must be imported before the app/websocket so the meter provider is registered
// before any module creates instruments.
import '../src/observability/otel';

import app from "../app";
import config from "../config";
import WebSocket from 'ws';
import websocket from "../websocket";
import { connectionTimeoutLoop } from "../src/websocket/connection-timeout-loop";
import HostipWebSocket from "../src/websocket/host-ip-websocket";
import { setupGracefulShutdown } from "../src/server/setup-graceful-shutdown";

const PING_INTERVAL_MS = 45000;
const HTTP_PORT = config.server.httpPort ?? null;

// Set up Express server
app.listen(HTTP_PORT, () => {
    console.warn(`Tunnelmole Service listening on http port ${HTTP_PORT}`);
});

// Set up WebSocket server
const wss = new WebSocket.Server({
    port: config.server.websocketPort,
    perMessageDeflate: {
      zlibDeflateOptions: {
        // See zlib defaults.
        chunkSize: 1024,
        memLevel: 7,
        level: 3
      },
      zlibInflateOptions: {
        chunkSize: 10 * 1024
      },
      // Other options settable:
      clientNoContextTakeover: true, // Defaults to negotiated value.
      serverNoContextTakeover: true, // Defaults to negotiated value.
      serverMaxWindowBits: 10, // Defaults to negotiated value.
      // Below options specified as default values.
      concurrencyLimit: 10, // Limits zlib concurrency for perf.
      threshold: 1024 // Size (in bytes) below which messages
      // should not be compressed.
    }
}, () => {
    console.warn(`Tunnelmole Service listening on websocket port ${config.server.websocketPort}`);
});

wss.on('connection', websocket);


// Ping/pong to stop connection timing out after 60 seconds (websocket default)
const noop = (): void => {
    // Client will send back pong automatically as per the Websocket spec
};
const interval = setInterval(() => {
    wss.clients.forEach((websocketClient) => {
        // Client will send back pong automatically as per the Websocket spec
        websocketClient.ping(noop);
    });
}, PING_INTERVAL_MS);

const isHostipWebSocket = (client: WebSocket): client is HostipWebSocket => {
    return 'connectionStart' in client && 'tunnelmoleClientId' in client;
};

// Timeout loop
const timeoutLoop = connectionTimeoutLoop({
    forEach: (callback: (websocket: HostipWebSocket) => void): void => {
        wss.clients.forEach((client) => {
            if (isHostipWebSocket(client)) {
                callback(client);
            }
        });
    }
});

wss.on('close', () => {
  clearInterval(timeoutLoop);
  clearInterval(interval);
});

// Graceful shutdown handling
setupGracefulShutdown();
