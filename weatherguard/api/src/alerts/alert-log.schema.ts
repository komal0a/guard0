import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AlertLogDocument = AlertLog & Document;

export enum AlertType {
  WEATHER = 'weather',
  SEVERE = 'severe',
  APPROVAL = 'approval',
  SYSTEM = 'system',
}

export enum AlertStatus {
  SENT = 'sent',
  FAILED = 'failed',
  PENDING = 'pending',
}

@Schema({ timestamps: true })
export class AlertLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true, enum: AlertType })
  type: AlertType;

  @Prop({ required: true })
  message: string;

  @Prop({ enum: AlertStatus, default: AlertStatus.PENDING })
  status: AlertStatus;

  @Prop()
  errorMessage?: string;

  @Prop()
  sentAt?: Date;

  @Prop({ type: Object })
  weatherData?: Record<string, any>;
}

export const AlertLogSchema = SchemaFactory.createForClass(AlertLog);

AlertLogSchema.index({ userId: 1, createdAt: -1 });
AlertLogSchema.index({ status: 1 });
