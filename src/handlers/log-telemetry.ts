import { Request, Response } from "express";
import parseJson from "../express/parse-json";
import { logTelemetryMessage } from "../logging/log-telemetry-message";
import { Message } from "../telemetry/message";
import { OK_NO_CONTENT } from "../http/status-codes";

interface TelemetryPayload {
    type?: unknown;
    data?: Record<string, unknown>;
}

const logTelemetry = async function(request : Request, response : Response): Promise<void> {
    const payload = parseJson(request.body as Buffer) as TelemetryPayload;

    if (typeof payload.type !== 'string') {
        console.warn(`Invalid telemetry message received: ${JSON.stringify(payload)}`);
        return;
    }

    if (!payload.data) {
        console.warn(`Invalid telemetry message received: ${JSON.stringify(payload)}`);
        return;
    }

    const message: Message = {
        type: payload.type,
        data: payload.data
    };

    await logTelemetryMessage(message);

    response.status(OK_NO_CONTENT);
    response.end();
}

export default logTelemetry;
