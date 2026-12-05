import { z } from "zod";

const shortText = (max: number) => z.string().trim().min(1).max(max);
const optionalDate = z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.date().optional());

export const createIncidentSchema = z.object({
  shortDescription: shortText(160),
  description: shortText(4_000),
  caller: shortText(100),
  email: z.email().max(180).transform((value) => value.toLowerCase()),
  category: z.enum(["Software", "Hardware", "Network", "Access", "Email", "Other"]),
  priority: z.enum(["Critical", "High", "Medium", "Low"]).default("Medium"),
  state: z.enum(["New", "In Progress", "On Hold", "Resolved", "Closed"]).default("New"),
  assignedTo: z.string().trim().max(100).default("Unassigned"),
  assignmentGroup: z.string().trim().max(100).default("Service Desk"),
});

export const updateIncidentSchema = z.object({
  shortDescription: shortText(160).optional(),
  description: shortText(4_000).optional(),
  category: z.enum(["Software", "Hardware", "Network", "Access", "Email", "Other"]).optional(),
  priority: z.enum(["Critical", "High", "Medium", "Low"]).optional(),
  state: z.enum(["New", "In Progress", "On Hold", "Resolved", "Closed"]).optional(),
  assignedTo: z.string().trim().max(100).optional(),
  assignmentGroup: z.string().trim().max(100).optional(),
  comment: z.string().trim().max(2_000).optional(),
});

export const createRequestSchema = z.object({
  catalogItemId: z.string().min(1),
  requestedFor: shortText(100),
  requestedBy: shortText(100).default("Jordan Davis"),
  description: shortText(2_000),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  neededBy: optionalDate,
});

export const decisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  notes: z.string().trim().max(1_000).default(""),
  actor: z.string().trim().min(1).max(100).default("Jordan Davis"),
});

export const updateRequestSchema = z.object({
  state: z.enum(["Pending", "Approved", "Rejected", "Fulfilled"]).optional(),
  description: shortText(2_000).optional(),
  quantity: z.coerce.number().int().min(1).max(99).optional(),
  neededBy: z.coerce.date().nullable().optional(),
});

export const createChangeSchema = z.object({
  shortDescription: shortText(160),
  description: shortText(3_000),
  type: z.enum(["Standard", "Normal", "Emergency"]).default("Normal"),
  risk: z.enum(["Low", "Moderate", "High"]).default("Moderate"),
  impact: z.enum(["Low", "Medium", "High"]).default("Medium"),
  requestedBy: shortText(100).default("Jordan Davis"),
  assignmentGroup: shortText(100).default("Infrastructure"),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine((change) => change.endDate > change.startDate, { message: "End date must be after start date", path: ["endDate"] });

export const updateChangeSchema = z.object({
  shortDescription: shortText(160).optional(),
  description: shortText(3_000).optional(),
  type: z.enum(["Standard", "Normal", "Emergency"]).optional(),
  state: z.enum(["Requested", "Assess", "Scheduled", "Implement", "Review", "Closed", "Rejected"]).optional(),
  risk: z.enum(["Low", "Moderate", "High"]).optional(),
  impact: z.enum(["Low", "Medium", "High"]).optional(),
  assignmentGroup: shortText(100).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const updateAssetSchema = z.object({
  assignedTo: z.string().trim().max(100).optional(),
  location: shortText(100).optional(),
  status: z.enum(["In use", "Available", "In maintenance", "Retired"]).optional(),
  department: shortText(100).optional(),
});
