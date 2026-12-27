import { metrics } from '@opentelemetry/api';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { resourceFromAttributes } from '@opentelemetry/resources';
import Proxy from '../proxy';

let isInitialized = false;
const SERVICE_NAME = 'tunnelmole-service';

/**
 * Initialise the OpenTelemetry metrics pipeline and export to the local OTel
 * Collector over OTLP/HTTP. Failures here must never prevent the service from
 * starting (metrics are best-effort).
 */
export function initObservability(): void {
    if (isInitialized) {
        return;
    }
    isInitialized = true;

    try {
        const exporter = new OTLPMetricExporter({
            url: process.env.OTEL_EXPORTER_OTLP_METRICS_ENDPOINT ?? 'http://127.0.0.1:4318/v1/metrics',
            timeoutMillis: 10000
        });

        const reader = new PeriodicExportingMetricReader({
            exporter,
            exportIntervalMillis: 30000,
            exportTimeoutMillis: 10000
        });

        const provider = new MeterProvider({
            resource: resourceFromAttributes({
                'service.name': SERVICE_NAME,
                'service.namespace': 'tunnelmole',
                'service.version': '0.0.1',
                'service.instance.id': process.env.HOSTNAME ?? SERVICE_NAME
            }),
            readers: [reader]
        });

        metrics.setGlobalMeterProvider(provider);

        const meter = metrics.getMeter(SERVICE_NAME);
        const activeTunnels = meter.createObservableGauge('tunnelmole.tunnels.active', {
            description: 'Number of tunnels currently connected to the service'
        });

        activeTunnels.addCallback((result) => {
            try {
                result.observe(Proxy.getInstance().listConnections().length);
            } catch {
                // Swallow metric callback errors; never affect the proxy.
            }
        });
    } catch (error) {
        console.error('Failed to initialise OpenTelemetry metrics', error);
    }
}

// Imported first by srv/index.ts, before app/websocket are loaded.
initObservability();
