import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument, UserStatus, AuthProvider } from './user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async findOrCreate(data: {
    name: string;
    email: string;
    provider: AuthProvider;
    providerId: string;
    avatarUrl?: string;
  }): Promise<UserDocument> {
    let user = await this.userModel.findOne({
      provider: data.provider,
      providerId: data.providerId,
    });

    if (!user) {
      user = await this.userModel.create(data);
    }

    return user;
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email });
  }

  async getPendingUsers(): Promise<UserDocument[]> {
    return this.userModel
      .find({ status: UserStatus.PENDING, isAdmin: false })
      .sort({ createdAt: -1 });
  }

  async getApprovedUsers(): Promise<UserDocument[]> {
    return this.userModel
      .find({ status: UserStatus.APPROVED, isAdmin: false })
      .sort({ approvedAt: -1 });
  }

  async getAllUsers(): Promise<UserDocument[]> {
    return this.userModel
      .find({ isAdmin: false })
      .sort({ createdAt: -1 });
  }

  async approveUser(userId: string, adminId: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.status = UserStatus.APPROVED;
    user.approvedAt = new Date();
    user.approvedBy = adminId;
    return user.save();
  }

  async rejectUser(userId: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.status = UserStatus.REJECTED;
    user.rejectedAt = new Date();
    return user.save();
  }

  async updateTelegram(
    userId: string,
    chatId: string,
    username?: string,
  ): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.telegramChatId = chatId;
    user.telegramUsername = username;
    return user.save();
  }

  async updateLocation(userId: string, location: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.location = location;
    return user.save();
  }

  async updateRequestMessage(userId: string, message: string): Promise<UserDocument> {
    const user = await this.findById(userId);
    user.requestMessage = message;
    return user.save();
  }

  async getApprovedUsersWithTelegram(): Promise<UserDocument[]> {
    return this.userModel.find({
      status: UserStatus.APPROVED,
      telegramChatId: { $exists: true, $ne: null },
      alertsEnabled: true,
      isAdmin: false,
    });
  }

  async getDashboardStats(): Promise<{
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    withTelegram: number;
  }> {
    const [total, pending, approved, rejected, withTelegram] = await Promise.all([
      this.userModel.countDocuments({ isAdmin: false }),
      this.userModel.countDocuments({ status: UserStatus.PENDING, isAdmin: false }),
      this.userModel.countDocuments({ status: UserStatus.APPROVED, isAdmin: false }),
      this.userModel.countDocuments({ status: UserStatus.REJECTED, isAdmin: false }),
      this.userModel.countDocuments({
        status: UserStatus.APPROVED,
        telegramChatId: { $exists: true, $ne: null },
        isAdmin: false,
      }),
    ]);

    return { total, pending, approved, rejected, withTelegram };
  }
}
