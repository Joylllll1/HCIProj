import mongoose from 'mongoose';

export const AUDIT_ACTIONS = ['trace', 'ban', 'unban', 'delete_post', 'delete_comment'];

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
      index: true,
    },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    targetPostId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
    targetBanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ban' },
    reason: { type: String },
    days: { type: Number },
    isManual: { type: Boolean },
    details: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Index for querying by action and time
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetUserId: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
