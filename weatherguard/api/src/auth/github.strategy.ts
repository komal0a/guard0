import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { UsersService } from '../users/users.service';
import { AuthProvider } from '../users/user.schema';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(private readonly usersService: UsersService) {
    super({
      clientID: process.env.GITHUB_CLIENT_ID || 'mock-github-client-id',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || 'mock-github-secret',
      callbackURL: `${process.env.API_URL || 'http://localhost:3001'}/auth/github/callback`,
      scope: ['user:email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: Function,
  ): Promise<any> {
    const email =
      profile.emails?.[0]?.value || `${profile.username}@github.com`;

    const user = await this.usersService.findOrCreate({
      providerId: profile.id,
      provider: AuthProvider.GITHUB,
      name: profile.displayName || profile.username,
      email,
      avatarUrl: profile.photos?.[0]?.value,
    });
    done(null, user);
  }
}
