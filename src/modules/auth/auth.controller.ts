/* ⚗️ Project SENKU · EventHive — auth HTTP handlers
 * Express 5 forwards rejected promises to the error middleware automatically.
 */
import { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { authService } from "./auth.service";
import { LoginInput, SignupInput } from "./auth.interface";

export const authController = {
  async signup(req: Request, res: Response): Promise<void> {
    const user = await authService.signup(req.body as SignupInput);
    sendResponse(res, 201, "User registered successfully", user);
  },

  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body as LoginInput);
    sendResponse(res, 200, "Login successful", result);
  },
};
