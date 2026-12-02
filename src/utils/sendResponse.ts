/* ⚗️ Project SENKU · EventHive — uniform success envelope
 * { success: true, message, data } — exactly as the spec requires.
 */
import { Response } from "express";

export const sendResponse = <T>(res: Response, statusCode: number, message: string, data: T): void => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};
