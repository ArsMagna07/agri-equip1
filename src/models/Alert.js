import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    equipment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true, index: true },
    type: { type: String, default: 'geofence' },
    message: { type: String, required: true },
    resolved: { type: Number, enum: [0, 1], default: 0, index: true },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Alert = mongoose.model('Alert', alertSchema);
