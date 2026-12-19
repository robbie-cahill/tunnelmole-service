// Hardcode to 100 to prevent abuse
const getDomainLimit = async (_apiKey: string): Promise<number> => {
    await Promise.resolve();
    return 100;
}

export {
    getDomainLimit
}
