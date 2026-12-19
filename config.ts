import fs from 'fs';
import toml from 'toml';

interface ServerConfig {
    httpPort: number;
    websocketPort: number;
    domain: string;
    password: string;
    maxRequestSize?: string;
    bannedIps?: string[];
    bannedClientIds?: string[];
    bannedHostnames?: string[];
}

interface MysqlConfig {
    host: string;
    user: string;
    password: string;
    database: string;
}

interface RuntimeConfig {
    debug: boolean;
    enableLogging: boolean;
    connectionTimeout: number;
    timeoutCheckFrequency: number;
}

interface Config {
    environment: string;
    server: ServerConfig;
    mysql: MysqlConfig;
    runtime: RuntimeConfig;
}

const CONFIG = toml.parse(fs.readFileSync('config-instance.toml').toString()) as Config;

export type { Config, MysqlConfig, RuntimeConfig, ServerConfig };
export default CONFIG;
