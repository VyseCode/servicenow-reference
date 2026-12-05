import { model, models, Schema } from "mongoose";

const assetSchema = new Schema(
  {
    assetTag: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    class: { type: String, required: true, enum: ["Computer", "Server", "Network device", "Mobile device", "Software"] },
    category: { type: String, required: true, maxlength: 80 },
    serialNumber: { type: String, required: true, trim: true, maxlength: 120 },
    assignedTo: { type: String, trim: true, maxlength: 100, default: "" },
    location: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, required: true, enum: ["In use", "Available", "In maintenance", "Retired"], default: "Available" },
    manufacturer: { type: String, required: true, maxlength: 100 },
    model: { type: String, required: true, maxlength: 100 },
    purchaseDate: { type: Date, default: null },
    warrantyUntil: { type: Date, default: null },
    cost: { type: Number, min: 0, default: 0 },
    department: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false },
);

assetSchema.index({ class: 1, status: 1, assignedTo: 1 });

export const Asset = models.Asset || model("Asset", assetSchema);
