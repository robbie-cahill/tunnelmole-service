import moment from "moment-timezone";
import config from "../../config";
import { getConnection } from "../mysql/connection";

export default async function addClientLog(clientId: string, eventKey: string, eventValue: string): Promise<void> {
    const connection = getConnection();
    const isLoggingEnabled = config.runtime.enableLogging ?? false;

    if (!isLoggingEnabled) {
        return;
    }

    const date = moment().tz('Australia/Sydney').format('YYYY-MM-DD HH:mm:ss');
    await connection.query(
        `INSERT INTO client_log
         VALUES (
             0,
             "${connection.escape(clientId)}",
             "${connection.escape(eventKey)}",
             "${connection.escape(eventValue)}",
             "${date}"
        )
    `);
}
