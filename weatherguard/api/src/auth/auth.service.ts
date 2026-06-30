import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserDocument } from '../users/user.schema';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  generateToken(user: UserDocument): string {
    const payload = {
      sub: user._id.toString(),
      email: user.email,
      isAdmin: user.isAdmin,
    };
    return this.jwtService.sign(payload);
  }

  buildRedirectUrl(user: UserDocument, frontendUrl: string): string {
    const token = this.generateToken(user);
    return `${frontendUrl}/auth/callback?token=${token}&userId=${user._id}`;
  }
}
