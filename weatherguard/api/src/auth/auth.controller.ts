import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
  Post,
  Body,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import {
  GoogleAuthGuard,
  GithubAuthGuard,
  JwtAuthGuard,
} from '../common/guards/auth.guard';
import { UserDocument } from '../users/user.schema';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  // ── Google OAuth ──────────────────────────────────────────────────────────
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleLogin() {
    // Passport redirects
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  googleCallback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as UserDocument;
    const url = this.authService.buildRedirectUrl(user, FRONTEND_URL);
    return res.redirect(url);
  }

  // ── GitHub OAuth ──────────────────────────────────────────────────────────
  @Get('github')
  @UseGuards(GithubAuthGuard)
  githubLogin() {}

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  githubCallback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as UserDocument;
    const url = this.authService.buildRedirectUrl(user, FRONTEND_URL);
    return res.redirect(url);
  }

  // ── Profile & helpers ─────────────────────────────────────────────────────
  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() req: Request) {
    const user = req.user as UserDocument;
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      status: user.status,
      isAdmin: user.isAdmin,
      provider: user.provider,
      telegramChatId: user.telegramChatId,
      telegramUsername: user.telegramUsername,
      location: user.location,
      alertsEnabled: user.alertsEnabled,
      createdAt: (user as any).createdAt,
    };
  }

  @Post('request-access')
  @UseGuards(JwtAuthGuard)
  async requestAccess(
    @Req() req: Request,
    @Body() body: { message?: string; location?: string },
  ) {
    const user = req.user as UserDocument;
    if (body.message) {
      await this.usersService.updateRequestMessage(
        user._id.toString(),
        body.message,
      );
    }
    if (body.location) {
      await this.usersService.updateLocation(user._id.toString(), body.location);
    }
    return { message: 'Access request submitted', status: 'pending' };
  }

  @Post('link-telegram')
  @UseGuards(JwtAuthGuard)
  async linkTelegram(
    @Req() req: Request,
    @Body() body: { chatId: string; username?: string },
  ) {
    const user = req.user as UserDocument;
    await this.usersService.updateTelegram(
      user._id.toString(),
      body.chatId,
      body.username,
    );
    return { message: 'Telegram linked successfully' };
  }
}
