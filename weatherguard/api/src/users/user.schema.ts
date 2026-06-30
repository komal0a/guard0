import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

export enum UserStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum AuthProvider {
  GOOGLE = 'google',
  GITHUB = 'github',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true, enum: AuthProvider })
  provider: AuthProvider;

  @Prop({ required: true })
  providerId: string;

  @Prop()
  avatarUrl?: string;

  @Prop({ enum: UserStatus, default: UserStatus.PENDING })
  status: UserStatus;

  @Prop({ default: false })
  isAdmin: boolean;

  @Prop()
  telegramChatId?: string;

  @Prop()
  telegramUsername?: string;

  @Prop()
  location?: string;

  @Prop()
  approvedAt?: Date;

  @Prop()
  approvedBy?: string;

  @Prop()
  rejectedAt?: Date;

  @Prop()
  requestMessage?: string;

  @Prop({ default: true })
  alertsEnabled: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Compound index to prevent duplicate social logins
UserSchema.index({ provider: 1, providerId: 1 }, { unique: true });
UserSchema.index({ email: 1 });
