declare module 'capitalize' {
    interface Capitalize {
        (input: string, preserve?: boolean): string;
        words(input: string, preserve?: boolean): string;
    }

    const capitalize: Capitalize;
    export default capitalize;
}

declare module 'randomstring' {
    const RANDOMSTRING: {
        generate(length: number): string;
    };
    export default RANDOMSTRING;
}

declare module 'reverse-dns-lookup' {
    export function verify(ip: string, ...domains: string[]): Promise<boolean>;
}
