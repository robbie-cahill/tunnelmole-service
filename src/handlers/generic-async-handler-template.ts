import { Request, Response } from "express";

const genericAction = async function(_request : Request, _response : Response): Promise<void> {
    await Promise.resolve();
}

export default genericAction;
