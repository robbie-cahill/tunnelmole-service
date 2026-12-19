import moment from "moment-timezone";
import config from "../../config";
import { Message } from "../telemetry/message";
import { getConnection } from "../mysql/connection";

const logTelemetryMessage = async function(message: Message): Promise<void> {
    const connection = getConnection();
    const isLoggingEnabled = config.runtime.enableLogging ?? false;

    if (!isLoggingEnabled) {
        return;
    }

    const date = moment().tz('Australia/Sydney').format('YYYY-MM-DD HH:mm:ss');
    const sql = `
        INSERT INTO client_telemetry
        (
            \`date\`,
            type,
            data
        )
        VALUES (
             "${date}",
             ${connection.escape(message.type)},
             '${JSON.stringify(message.data)}'
        )
    `;

    await connection.query(sql);
}

export { logTelemetryMessage };
