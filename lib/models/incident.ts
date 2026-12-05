import { model, models, Schema } from "mongoose";

const commentSchema = new Schema(
  {
    body: { type: String, required: true, trim: true, maxlength: 2_000 },
    author: { type: String, required: true, trim: true, maxlength: 100 },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { _id: true },
);

const incidentSchema = new Schema(
  {
    number: { type: String, required: true, unique: true, index: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 4_000 },
    caller: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
    category: { type: String, required: true, enum: ["Software", "Hardware", "Network", "Access", "Email", "Other"] },
    priority: { type: String, required: true, enum: ["Critical", "High", "Medium", "Low"], default: "Medium" },
    state: { type: String, required: true, enum: ["New", "In Progress", "On Hold", "Resolved", "Closed"], default: "New" },
    assignedTo: { type: String, required: true, default: "Unassigned", maxlength: 100 },
    assignmentGroup: { type: String, required: true, default: "Service Desk", maxlength: 100 },
    comments: { type: [commentSchema], default: [] },
    openedAt: { type: Date, required: true, default: Date.now },
    dueAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

incidentSchema.index({ state: 1, priority: 1, updatedAt: -1 });
incidentSchema.index({ shortDescription: "text", number: "text", caller: "text" });

export const Incident = models.Incident || model("Incident", incidentSchema);
