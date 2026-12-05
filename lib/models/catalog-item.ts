import { model, models, Schema } from "mongoose";

const catalogItemSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 1_000 },
    category: { type: String, required: true, enum: ["Hardware", "Software", "Access", "Workplace", "Accounts"] },
    icon: { type: String, required: true, default: "▦", maxlength: 8 },
    estimatedDelivery: { type: String, required: true, maxlength: 80 },
    price: { type: Number, min: 0, default: 0 },
    approvalRequired: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

export const CatalogItem = models.CatalogItem || model("CatalogItem", catalogItemSchema);
