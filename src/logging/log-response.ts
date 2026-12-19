import ForwardedResponseMessage from "../messages/forwarded-response-message"

const logResponse = (response: ForwardedResponseMessage, tunnelmoleSubdomain: string): void => {
    if (process.env.TUNNELMOLE_LOG_LEVEL === "debug") {
        console.warn(`Response from ${tunnelmoleSubdomain}: ${JSON.stringify(response)}`)
    }
}

export { logResponse };
