import mongoose from 'mongoose';

const dailyStatSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    steps: { type: Number, default: 0, min: 0, max: 100000 },
    weightKg: { type: Number, min: 20, max: 400 }
  },
  { timestamps: true }
);

dailyStatSchema.index({ user: 1, date: 1 }, { unique: true });

export const DailyStat = mongoose.model('DailyStat', dailyStatSchema);
