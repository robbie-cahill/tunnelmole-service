import type { NextFunction, Request, Response } from 'express';
import { metrics } from '@opentelemetry/api';
import type { Counter, Histogram } from '@opentelemetry/api';

type RouteName =
    | 'tunnelmole-connections'
    | 'tunnelmole-log-telemetry'
    | 'tunnelmole-unreserve-subdomain'
    | 'tunnel';

const routeForRequest = (req: Request): RouteName => {
    if (req.path === '/tunnelmole-connections') {
        return 'tunnelmole-connections';
    }
    if (req.path === '/tunnelmole-log-telemetry') {
        return 'tunnelmole-log-telemetry';
    }
    if (req.path === '/tunnelmole/unreserve-subdomain') {
        return 'tunnelmole-unreserve-subdomain';
    }
    // Everything else is an arbitrary user tunnel URL: use a single bounded
    // route label so cardinality stays constant regardless of requested paths.
    return 'tunnel';
};

const NANOSECONDS_PER_SECOND = 1000 * 1000 * 1000;

const statusClass = (statusCode: number): string => {
    const group = Math.floor(statusCode / 100);
    return `${group}xx`;
};

let requestCounter: Counter | undefined;
let requestDuration: Histogram | undefined;

const getRequestCounter = (): Counter => {
    requestCounter ??= metrics.getMeter('tunnelmole-service').createCounter('tunnelmole.http.requests', {
        description: 'Incoming HTTP requests handled by tunnelmole-service'
    });
    return requestCounter;
};

const getRequestDuration = (): Histogram => {
    requestDuration ??= metrics.getMeter('tunnelmole-service').createHistogram('tunnelmole.http.request.duration', {
        description: 'Duration of incoming HTTP requests handled by tunnelmole-service',
        unit: 's'
    });
    return requestDuration;
};

/**
 * Bounded-cardinality HTTP metrics middleware. Routes are reduced to a fixed
 * set (never the raw request path), so tunnel traffic cannot explode
 * Prometheus series count.
 */
export const httpMetricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const start = process.hrtime.bigint();
    const route = routeForRequest(req);

    res.on('finish', () => {
        try {
            const durationSeconds = Number(process.hrtime.bigint() - start) / NANOSECONDS_PER_SECOND;
            const labels = {
                route,
                method: req.method,
                status_class: statusClass(res.statusCode)
            };
            getRequestCounter().add(1, labels);
            getRequestDuration().record(durationSeconds, labels);
        } catch {
            // Metrics must never affect request handling.
        }
    });

    next();
};
