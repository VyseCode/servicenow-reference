import { model, models, Schema } from "mongoose";

const serviceRequestSchema = new Schema(
  {
    number: { type: String, required: true, unique: true, index: true },
    catalogItemId: { type: Schema.Types.ObjectId, ref: "CatalogItem", required: true },
    itemName: { type: String, required: true, trim: true, maxlength: 140 },
    requestedFor: { type: String, required: true, trim: true, maxlength: 100 },
    requestedBy: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2_000 },
    quantity: { type: Number, required: true, min: 1, max: 99, default: 1 },
    state: { type: String, required: true, enum: ["Pending", "Approved", "Rejected", "Fulfilled"], default: "Pending" },
    approvalState: { type: String, required: true, enum: ["Requested", "Approved", "Rejected"], default: "Requested" },
    approvalNotes: { type: String, trim: true, maxlength: 1_000, default: "" },
    neededBy: { type: Date, default: null },
    approvedBy: { type: String, trim: true, maxlength: 100, default: "" },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

serviceRequestSchema.index({ state: 1, approvalState: 1, createdAt: -1 });

export const ServiceRequest = models.ServiceRequest || model("ServiceRequest", serviceRequestSchema);
