import mongoose from 'mongoose';

const equipmentSchema = new mongoose.Schema(
  {
    owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    tech_level: { type: String, enum: ['basic', 'advanced'], default: 'basic' },
    mode: { type: String, enum: ['rent', 'buy', 'both'], default: 'rent' },
    rent_per_day: { type: Number, default: 0, min: 0 },
    buy_price: { type: Number, default: 0, min: 0 },
    deposit: { type: Number, default: 0, min: 0 },
    district: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: '' },
    serial_no: { type: String, default: '' },
    gps_enabled: { type: Number, enum: [0, 1], default: 0 },
    device_key: { type: String, default: null },
    base_lat: { type: Number, default: 18.5204 },
    base_lng: { type: Number, default: 73.8567 },
    radius_km: { type: Number, default: 15 },
    geo_radius_km: { type: Number, default: 50 },
    status: { type: String, enum: ['available', 'maintenance', 'hidden', 'active'], default: 'available', index: true },
    emoji: { type: String, default: '🚜' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        delete ret.device_key;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Equipment = mongoose.model('Equipment', equipmentSchema);
