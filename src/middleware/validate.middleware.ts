/* ⚗️ Project SENKU · EventHive — Zod request-body validator
 * On failure → 400 { success:false, message:"Validation Error", errors:[{field,message}] }
 * On success → req.body is replaced with the parsed (trimmed, stripped) value.
 */
import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { AppError, FieldError } from "../utils/AppError";

export const validateBody = (schema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // Express 5 leaves req.body undefined when no JSON was sent.
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const errors: FieldError[] = result.error.issues.map((issue: { path: PropertyKey[]; message: string }) => ({
        field: issue.path.length > 0 ? issue.path.map(String).join(".") : "body",
        message: issue.message,
      }));
      throw AppError.badRequest("Validation Error", errors);
    }

    req.body = result.data;
    next();
  };
};
