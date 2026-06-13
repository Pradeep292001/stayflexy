import { BaseService } from "@lib/baseService";
import {
  generateAccessToken,
  verifyAccessToken,
  getAccessTokenExpiresIn,
  type AccessTokenPayload,
} from "../utils/jwt";
import { generateRefreshToken, hashToken, type RefreshTokenPair } from "../utils/crypto";
import type { RefreshTokenRepository } from "../repositories";
import type { User } from "../types";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface TokenPersistOptions {
  ipAddress: string | null;
  userAgent: string | null;
}

export class TokenService extends BaseService {
  protected readonly moduleName = "TokenService";

  constructor(private readonly refreshTokenRepo: RefreshTokenRepository) {
    super();
  }

  generateAccessToken(user: Pick<User, "id" | "email" | "role" | "organizationId">): string {
    return generateAccessToken(user.id, user.email, user.role, user.organizationId);
  }

  generateRefreshTokenPair(): RefreshTokenPair {
    return generateRefreshToken();
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    return verifyAccessToken(token);
  }

  hashRefreshToken(plaintext: string): string {
    return hashToken(plaintext);
  }

  getAccessTokenExpiresIn(): number {
    return getAccessTokenExpiresIn();
  }

  async issueTokenPair(
    user: Pick<User, "id" | "email" | "role" | "organizationId">,
    opts: TokenPersistOptions
  ): Promise<TokenPair> {
    return this.execute("issueTokenPair", async () => {
      const accessToken = this.generateAccessToken(user);
      const { plaintext, hash, expiresAt } = this.generateRefreshTokenPair();

      await this.refreshTokenRepo.create({
        userId: user.id,
        tokenHash: hash,
        expiresAt,
        ipAddress: opts.ipAddress,
        userAgent: opts.userAgent,
      });

      return {
        accessToken,
        refreshToken: plaintext,
        expiresIn: this.getAccessTokenExpiresIn(),
      };
    });
  }

  async rotateRefreshToken(
    oldTokenHash: string,
    tokenId: string,
    user: Pick<User, "id" | "email" | "role" | "organizationId">,
    opts: TokenPersistOptions
  ): Promise<TokenPair> {
    return this.execute("rotateRefreshToken", async () => {
      // Revoke old token
      await this.refreshTokenRepo.update(tokenId, { revokedAt: new Date() });

      // Issue new pair
      return this.issueTokenPair(user, opts);
    });
  }
}
