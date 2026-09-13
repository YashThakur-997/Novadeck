import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error(
    "[FATAL] JWT_SECRET environment variable must be set in production. Server startup aborted."
  );
}

const JWT_SECRET = process.env.JWT_SECRET || "novadeck-dev-secret-do-not-use-in-prod";

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 12);
};

export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateToken = (payload: {
  id: string;
  role: string;
  restaurantId?: string | null;
}): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string) => {
  return jwt.verify(token, JWT_SECRET) as {
    id: string;
    role: string;
    restaurantId?: string | null;
    iat: number;
    exp: number;
  };
};
