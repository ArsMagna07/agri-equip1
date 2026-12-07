import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true, index: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['farmer', 'owner', 'admin'], default: 'farmer' },
    district: { type: String, default: 'Pune', trim: true },
    id_type: { type: String, enum: ['aadhaar', 'voter'], default: 'voter' },
    id_last4: { type: String, trim: true },
    fpo_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Fpo', default: null },
    verified: { type: Number, enum: [0, 1], default: 0 },
    language: { type: String, enum: ['en', 'hi', 'mr'], default: 'mr' },
    fleet_partner: { type: Number, enum: [0, 1], default: 0 },
    monthly_payout: { type: Number, default: 0 },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret.password_hash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
