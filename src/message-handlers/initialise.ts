import InitialiseMessage from '../messages/initialise-message';
import HostipWebSocket from '../websocket/host-ip-websocket';
import HostnameAssignedMessage from '../messages/hostname-assigned-message';
import config from '../../config';
import Proxy from '../proxy';
import HostnameAlreadyTakenMessage from '../messages/hostname-already-taken';
import addClientLog from '../metrics/add-client-log';
import { BANNED_CLIENT_IDS } from '../../security/banned-client-ids';
import { INDEX_OF_NOT_FOUND } from '../../constants';
import { BANNED_IPS } from '../../security/banned-ips';
import { BANNED_HOSTNAMES } from '../../security/banned-hostnames';
import ReservedDomain from '../model/reserved-domain';
import { DOMAIN_ALREADY_RESERVED, ERROR, SUCCESS, TOO_MANY_DOMAINS, reserveDomain } from '../reserved-domain/reserved-domain';
import DomainAlreadyReserved from '../messages/domain-already-reserved';
import TooManyDomains from '../messages/domain-reservation-error';
import DomainReservationError from '../messages/domain-reservation-error';
import { authorize } from '../authentication/authorize';
import randomstring from 'randomstring';
import { verify } from 'reverse-dns-lookup';
import { TWELVE_HOURS_IN_SECONDS } from '../../constants';

const RANDOM_SUBDOMAIN_LENGTH = 6;

const sendShadowBanMessage = (hostname: string, websocket: HostipWebSocket): void => {
    // Make this service look like its working, when in fact its not
    const fakeHostnameAssignedMessage: HostnameAssignedMessage = {
        type: 'hostnameAssigned',
        hostname
    };

    websocket.sendMessage(fakeHostnameAssignedMessage);

    setTimeout(() => {
        websocket.close();
    }, TWELVE_HOURS_IN_SECONDS * 1000);
};

const reserveRequestedSubdomain = async (
    message: InitialiseMessage,
    websocket: HostipWebSocket,
    randomSubdomain: string
): Promise<string> => {
    const reservedDomain: ReservedDomain = {
        apiKey: message.apiKey ?? '',
        subdomain: message.subdomain ?? ''
    };

    // Reserve and set the requested domain, or send back a message in case of failure
    const result = await reserveDomain(reservedDomain);
    switch (result) {
        case TOO_MANY_DOMAINS: {
            const tooManyDomains: TooManyDomains = {
                type: "tooManyDomains",
                subdomain: randomSubdomain
            };

            websocket.sendMessage(tooManyDomains);
            return randomSubdomain;
        }
        case DOMAIN_ALREADY_RESERVED: {
            const domainAlreadyReservedMessage: DomainAlreadyReserved = {
                type: "domainAlreadyReserved",
                subdomain: reservedDomain.subdomain,
            };

            websocket.sendMessage(domainAlreadyReservedMessage);
            return randomSubdomain;
        }
        case SUCCESS:
            return reservedDomain.subdomain;
        case ERROR: {
            const domainReservationError: DomainReservationError = {
                type: "domainReservationError",
                subdomain: randomSubdomain
            };

            websocket.sendMessage(domainReservationError);
            return randomSubdomain;
        }
        default:
            return randomSubdomain;
    }
};

const isBannedConnection = async (websocket: HostipWebSocket, clientId: string): Promise<boolean> => {
    let isBannedHostname: boolean;

    try {
        isBannedHostname = await verify(websocket.ipAddress, ...BANNED_HOSTNAMES);
    } catch {
        // Sometimes hostnames fail to be looked up, ignore this error
        isBannedHostname = false;
    }

    // "Shadow ban" banned client ids and banned ip addresses
    return isBannedHostname ||
        BANNED_CLIENT_IDS.indexOf(clientId) !== INDEX_OF_NOT_FOUND ||
        BANNED_IPS.indexOf(websocket.ipAddress) !== INDEX_OF_NOT_FOUND;
};

const registerConnection = async (
    message: InitialiseMessage,
    websocket: HostipWebSocket,
    hostname: string
): Promise<void> => {
    const proxy = Proxy.getInstance();
    const clientId = message.clientId;

    // Check for an existing connection for this hostname
    // If there is an existing connection for this hostname and the client id matches the one passed by the client, replace the websocket with the new one
    // if there is an existing connection for this hostname but the client id does not match, send back a hostnameAlreadyTaken message
    const existingConnection = proxy.findConnectionByHostname(hostname);
    if (typeof existingConnection === 'undefined') {
        await addClientLog(clientId, "initialized", hostname);
        proxy.addConnection(hostname, websocket, clientId, message.apiKey ?? '', websocket.ipAddress);
    } else if (existingConnection.clientId === clientId) { // Consider using api key instead to establish subdomain ownership?
        proxy.replaceWebsocket(hostname, websocket);
    } else {
        const hostnameAlreadyTaken : HostnameAlreadyTakenMessage = {
            type: 'hostnameAlreadyTaken',
            hostname
        };

        websocket.sendMessage(hostnameAlreadyTaken);
    }
};

export default async function initialise(message: InitialiseMessage, websocket: HostipWebSocket): Promise<boolean | undefined> {
    const randomSubdomain = generateRandomSubdomain(websocket);
    let subdomain = randomSubdomain;
    const isAuthorized = await authorize(message, websocket, randomSubdomain);

    if (!isAuthorized) {
        // You shall not pass
        return false;
    }

    // By default use a random subdomain unless the subscription is valid and a subdomain is passed
    if (typeof message.subdomain === 'string') {
        subdomain = await reserveRequestedSubdomain(message, websocket, randomSubdomain);
    }

    const hostname = `${subdomain}.${config.server.domain}`;
    const isBanned = await isBannedConnection(websocket, message.clientId);

    if (isBanned) {
        sendShadowBanMessage(hostname, websocket);
        return;
    }

    // Add websocket to proxy connections for future web requests to use
    await registerConnection(message, websocket, hostname);

    const hostnameAssignedMessage : HostnameAssignedMessage = {
        type: 'hostnameAssigned',
        hostname
    }

    websocket.sendMessage(hostnameAssignedMessage);

    console.warn(`Websocket connection initialised for client id${message.clientId}`);
}

const generateRandomSubdomain = (websocket: HostipWebSocket) : string => {
    const randomString : string = randomstring.generate(RANDOM_SUBDOMAIN_LENGTH);
    let subdomain = randomString.toLowerCase();
    const ipTransformed = websocket.ipAddress.replace(/\./g, '-');
    subdomain = `${subdomain}-ip-${ipTransformed}`;
    return subdomain;
}
