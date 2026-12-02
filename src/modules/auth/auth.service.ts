/* ⚗️ Project SENKU · EventHive — auth business logic */
import bcrypt from "bcrypt";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { signToken } from "../../utils/jwt";
import { authRepository } from "./auth.repository";
import { LoginInput, PublicUser, SignupInput } from "./auth.interface";

const INVALID_CREDENTIALS = "Invalid email or password";

export const authService = {
  async signup(input: SignupInput): Promise<PublicUser> {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict("Email is already registered");
    }

    const hashed = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
    // A concurrent duplicate still hits the UNIQUE constraint → 409 via error middleware.
    return authRepository.create({ ...input, password: hashed });
  },

  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    // Same message whether the email or the password is wrong.
    if (!user) throw AppError.unauthorized(INVALID_CREDENTIALS);

    const matches = await bcrypt.compare(input.password, user.password);
    if (!matches) throw AppError.unauthorized(INVALID_CREDENTIALS);

    const token = signToken({ id: user.id, role: user.role });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  },
};
