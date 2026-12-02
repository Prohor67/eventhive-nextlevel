/* ⚗️ Project SENKU · EventHive — centralized error handler
 * Never leaks stack traces or raw SQL errors to the client.
 */
import { NextFunction, Request, Response } from "express";
import { AppError, FieldError } from "../utils/AppError";
import { senkuLog } from "../utils/senku";

interface ErrorBody {
  success: false;
  message: string;
  errors?: FieldError[];
}

interface PgLikeError {
  code?: string;
  constraint?: string;
}

const isPgError = (err: unknown): err is PgLikeError =>
  typeof err === "object" && err !== null && typeof (err as PgLikeError).code === "string";

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  let status = 500;
  const body: ErrorBody = { success: false, message: "Internal Server Error" };

  if (err instanceof AppError) {
    status = err.statusCode;
    body.message = err.message;
    if (err.errors && err.errors.length > 0) body.errors = err.errors;
  } else if (
    typeof err === "object" &&
    err !== null &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    // Malformed JSON body from express.json()
    status = 400;
    body.message = "Validation Error";
    body.errors = [{ field: "body", message: "Malformed JSON in request body" }];
  } else if (isPgError(err)) {
    // Database-level safety net (constraints mirror the app checks).
    switch (err.code) {
      case "23505": // unique_violation
        status = 409;
        body.message = err.constraint?.includes("email")
          ? "Email is already registered"
          : "Resource already exists";
        break;
      case "23514": // check_violation
      case "23502": // not_null_violation
      case "22P02": // invalid_text_representation
      case "22003": // numeric_value_out_of_range
      case "22007": // invalid_datetime_format
      case "22008": // datetime_field_overflow
        status = 400;
        body.message = "Invalid input: the data violates a database rule";
        break;
      case "23503": // foreign_key_violation
        status = 404;
        body.message = "Referenced resource does not exist";
        break;
      default:
        break;
    }
  }

  if (status >= 500) {
    senkuLog.error("Unhandled error", err);
  }

  res.status(status).json(body);
};
