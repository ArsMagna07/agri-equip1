import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    equipment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true, index: true },
    farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    order_type: { type: String, enum: ['rent', 'buy'], default: 'rent' },
    days: { type: Number, required: true, min: 0 },
    fulfilment: { type: String, enum: ['pickup', 'delivery'], default: 'pickup' },
    rent_total: { type: Number, required: true, min: 0 },
    deposit: { type: Number, default: 0, min: 0 },
    platform_fee: { type: Number, default: 250, min: 0 },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'paid', 'in_use', 'completed', 'rejected', 'cancelled'],
      default: 'requested',
      index: true,
    },
    handover_notes: { type: String, default: '' },
    payment_ref: { type: String, default: null },
    paid_at: { type: Date, default: null },
    handed_over_at: { type: Date, default: null },
    return_notes: { type: String, default: '' },
    returned_on: { type: String, default: null },
    late_fee: { type: Number, default: 0 },
    damage_charge: { type: Number, default: 0 },
    deposit_refund: { type: Number, default: 0 },
    extra_due: { type: Number, default: 0 },
    owner_payout: { type: Number, default: 0 },
    rating: { type: Number, min: 1, max: 5, default: null },
    review: { type: String, default: '' },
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

export const Booking = mongoose.model('Booking', bookingSchema);
