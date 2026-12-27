import tunnelmoleConnections from './src/handlers/tunnelmole-connections';
import handleRequest from './src/handlers/handle-request';
import logTelemetry from './src/handlers/log-telemetry';

import express from 'express';
import getRawBody from 'raw-body';
import unreserveSubdomain from './src/handlers/unreserve-subdomain';
import config from './config';
import { PAYLOAD_TOO_LARGE } from './src/http/status-codes';
import { httpMetricsMiddleware } from './src/observability/http-metrics';
const app = express();

app.use(httpMetricsMiddleware);

const isEntityTooLargeError = (error: unknown): boolean => {
    return typeof error === 'object' &&
        error !== null &&
        'type' in error &&
        error.type === 'entity.too.large';
};

app.use(async (req, res, next) => {
    try {
        const body = await getRawBody(req, {
            limit: config.server.maxRequestSize ?? '5mb',
        });
        req.body = body;
        next();
    } catch (error) {
        if (isEntityTooLargeError(error)) {
            res.status(PAYLOAD_TOO_LARGE).send('Request entity too large');
        } else {
            next(error);
        }
    }
});

app.get("/tunnelmole-connections", tunnelmoleConnections);
app.post("/tunnelmole-log-telemetry", logTelemetry);
app.delete("/tunnelmole/unreserve-subdomain", unreserveSubdomain);

/**
 * Handle incoming HTTP(s) requests for existing connections
 */
app.all("*", handleRequest);

/**
 * Initialize a new WebSocket connection with a Client
 */
export default app;
