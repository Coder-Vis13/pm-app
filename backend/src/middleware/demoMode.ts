import { NextFunction, Request, Response } from "express";

declare global {
  namespace Express {
    interface Request {
      isDemoMode: boolean;
    }
  }
}

// Marks requests that belong to the in-memory demo session.
export function demoMode(req: Request, _res: Response, next: NextFunction) {
  req.isDemoMode = req.header("x-demo-mode") === "true";
  next();
}
