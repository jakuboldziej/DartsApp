import { errors, jwtVerify, SignJWT } from 'jose';

export const ACCESS_TTL_SECONDS = 15 * 60;
const ALGORITHM = 'HS256';

export const createAccessTokens = (secret: string) => {
  const key = new TextEncoder().encode(secret);

  return {
    sign: (userId: string) =>
      new SignJWT()
        .setProtectedHeader({ alg: ALGORITHM })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
        .sign(key),

    verify: async (token: string): Promise<string | null> => {
      try {
        const { payload } = await jwtVerify(token, key, { algorithms: [ALGORITHM] });
        return payload.sub ?? null;
      } catch (error) {
        if (error instanceof errors.JOSEError) return null;
        throw error;
      }
    },
  };
};

export type AccessTokens = ReturnType<typeof createAccessTokens>;
