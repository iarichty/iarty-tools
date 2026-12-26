/**
 * Pure client-side helpers for Chmod permissions, IPv4 CIDR subnetting, and HTTP status codes.
 */

export interface ChmodState {
    owner: [boolean, boolean, boolean]; // r, w, x
    group: [boolean, boolean, boolean];
    other: [boolean, boolean, boolean];
}

export function chmodToOctal(state: ChmodState): string {
    const bits = (b: [boolean, boolean, boolean]) => (b[0] ? 4 : 0) + (b[1] ? 2 : 0) + (b[2] ? 1 : 0);
    return `${bits(state.owner)}${bits(state.group)}${bits(state.other)}`;
}

export function chmodToSymbolic(state: ChmodState): string {
    const sym = (b: [boolean, boolean, boolean]) =>
        `${b[0] ? 'r' : '-'}${b[1] ? 'w' : '-'}${b[2] ? 'x' : '-'}`;
    return `${sym(state.owner)}${sym(state.group)}${sym(state.other)}`;
}

export function octalToChmod(octal: string): ChmodState | null {
    const clean = octal.trim();
    if (!/^[0-7]{3}$/.test(clean)) return null;
    const decode = (digit: number): [boolean, boolean, boolean] => [
        Boolean(digit & 4),
        Boolean(digit & 2),
        Boolean(digit & 1),
    ];
    return {
        owner: decode(Number(clean[0])),
        group: decode(Number(clean[1])),
        other: decode(Number(clean[2])),
    };
}

export interface CidrInfo {
    valid: boolean;
    error?: string;
    network: string;
    broadcast: string;
    netmask: string;
    firstHost: string;
    lastHost: string;
    totalAddresses: number;
    usableHosts: number;
}

function intToIp(num: number): string {
    return [
        (num >>> 24) & 255,
        (num >>> 16) & 255,
        (num >>> 8) & 255,
        num & 255,
    ].join('.');
}

export function calculateCidr(input: string): CidrInfo {
    const empty: CidrInfo = {
        valid: false,
        network: '',
        broadcast: '',
        netmask: '',
        firstHost: '',
        lastHost: '',
        totalAddresses: 0,
        usableHosts: 0,
    };
    const match = input.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!match) return { ...empty, error: 'Use IPv4 CIDR format, e.g. 192.168.1.0/24' };

    const octets = match.slice(1, 5).map(Number);
    const prefix = Number(match[5]);
    if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) {
        return { ...empty, error: 'Octets must be 0–255 and prefix 0–32.' };
    }

    const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | (~maskInt >>> 0)) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);
    const firstInt = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0;
    const lastInt = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

    return {
        valid: true,
        network: intToIp(networkInt),
        broadcast: intToIp(broadcastInt),
        netmask: intToIp(maskInt),
        firstHost: intToIp(firstInt),
        lastHost: intToIp(lastInt),
        totalAddresses: total,
        usableHosts: usable,
    };
}

export interface HttpStatusEntry {
    code: number;
    name: string;
    category: '1xx' | '2xx' | '3xx' | '4xx' | '5xx';
    description: string;
}

export const HTTP_STATUS_CODES: HttpStatusEntry[] = [
    { code: 100, name: 'Continue', category: '1xx', description: 'Client should continue with the request.' },
    { code: 101, name: 'Switching Protocols', category: '1xx', description: 'Server is switching protocols (e.g., WebSocket).' },
    { code: 200, name: 'OK', category: '2xx', description: 'Standard success response.' },
    { code: 201, name: 'Created', category: '2xx', description: 'New resource successfully created.' },
    { code: 202, name: 'Accepted', category: '2xx', description: 'Request accepted for async processing.' },
    { code: 204, name: 'No Content', category: '2xx', description: 'Success with no response body.' },
    { code: 301, name: 'Moved Permanently', category: '3xx', description: 'Resource permanently moved to new URL.' },
    { code: 302, name: 'Found', category: '3xx', description: 'Temporary redirect to another URL.' },
    { code: 304, name: 'Not Modified', category: '3xx', description: 'Cached copy is still valid.' },
    { code: 307, name: 'Temporary Redirect', category: '3xx', description: 'Temporary redirect keeping HTTP method.' },
    { code: 308, name: 'Permanent Redirect', category: '3xx', description: 'Permanent redirect keeping HTTP method.' },
    { code: 400, name: 'Bad Request', category: '4xx', description: 'Malformed syntax or invalid parameters.' },
    { code: 401, name: 'Unauthorized', category: '4xx', description: 'Authentication required or failed.' },
    { code: 403, name: 'Forbidden', category: '4xx', description: 'Authenticated but lacking permission.' },
    { code: 404, name: 'Not Found', category: '4xx', description: 'Requested resource does not exist.' },
    { code: 405, name: 'Method Not Allowed', category: '4xx', description: 'HTTP method not supported on route.' },
    { code: 409, name: 'Conflict', category: '4xx', description: 'Request conflicts with current resource state.' },
    { code: 413, name: 'Payload Too Large', category: '4xx', description: 'Request body exceeds server limit.' },
    { code: 415, name: 'Unsupported Media Type', category: '4xx', description: 'Content-Type is not supported.' },
    { code: 422, name: 'Unprocessable Entity', category: '4xx', description: 'Semantic or validation error in payload.' },
    { code: 429, name: 'Too Many Requests', category: '4xx', description: 'Rate limit exceeded.' },
    { code: 500, name: 'Internal Server Error', category: '5xx', description: 'Unexpected server-side error.' },
    { code: 502, name: 'Bad Gateway', category: '5xx', description: 'Invalid response from upstream server.' },
    { code: 503, name: 'Service Unavailable', category: '5xx', description: 'Server overloaded or in maintenance.' },
    { code: 504, name: 'Gateway Timeout', category: '5xx', description: 'Upstream server timed out.' },
];
