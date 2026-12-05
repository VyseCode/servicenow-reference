import { model, models, Schema } from "mongoose";

const changeRequestSchema = new Schema(
  {
    number: { type: String, required: true, unique: true, index: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 3_000 },
    type: { type: String, required: true, enum: ["Standard", "Normal", "Emergency"], default: "Normal" },
    state: { type: String, required: true, enum: ["Requested", "Assess", "Scheduled", "Implement", "Review", "Closed", "Rejected"], default: "Requested" },
    approvalState: { type: String, required: true, enum: ["Requested", "Approved", "Rejected"], default: "Requested" },
    risk: { type: String, required: true, enum: ["Low", "Moderate", "High"], default: "Moderate" },
    impact: { type: String, required: true, enum: ["Low", "Medium", "High"], default: "Medium" },
    requestedBy: { type: String, required: true, trim: true, maxlength: 100 },
    assignmentGroup: { type: String, required: true, trim: true, maxlength: 100 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    approvalNotes: { type: String, trim: true, maxlength: 1_000, default: "" },
    approvedBy: { type: String, trim: true, maxlength: 100, default: "" },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

changeRequestSchema.index({ startDate: 1, state: 1 });

export const ChangeRequest = models.ChangeRequest || model("ChangeRequest", changeRequestSchema);
