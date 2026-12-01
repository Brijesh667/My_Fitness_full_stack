import mongoose from 'mongoose';

const ragSourceSchema = new mongoose.Schema(
  {
    sourceName: { type: String, required: true, trim: true, maxlength: 200 },
    namespace: { type: String, required: true, trim: true, maxlength: 100 },
    checksum: { type: String, required: true, trim: true, maxlength: 128 },
    embeddingModel: { type: String, required: true, trim: true, maxlength: 100 },
    dimensions: { type: Number, required: true, min: 1 },
    chunks: { type: Number, default: 0, min: 0 },
    ingestedAt: { type: Date, default: Date.now }
  },
  { timestamps: true, collection: 'rag_sources' }
);

ragSourceSchema.index({ sourceName: 1, namespace: 1 }, { unique: true });

export const RagSource = mongoose.model('RagSource', ragSourceSchema);
