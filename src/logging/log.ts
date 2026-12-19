import config from "../../config";

export default function log(message: unknown, level : 'info'|'warning'|'error' = 'info'): void {
    switch (level) {
        case 'info':
            if (config.runtime.debug) {
                console.warn(message);
            }
            break;
        case 'warning':
            console.warn(message);
            break;
        case 'error':
            console.error(message);
            break;
        default:
            console.warn(message);
            break;
    }
}
