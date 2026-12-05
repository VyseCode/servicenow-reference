import { Types } from "mongoose";
import { z } from "zod";
import { Asset } from "../models/asset";
import { CatalogItem } from "../models/catalog-item";
import { ChangeRequest } from "../models/change-request";
import { Counter } from "../models/counter";
import { Incident } from "../models/incident";
import { ServiceRequest } from "../models/service-request";
import {
  createChangeSchema,
  createIncidentSchema,
  createRequestSchema,
  decisionSchema,
  updateAssetSchema,
  updateChangeSchema,
  updateIncidentSchema,
  updateRequestSchema,
} from "../validation";

export class ServiceError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "ServiceError";
  }
}

type Filters = Record<string, string | undefined>;

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const search = (value?: string) => value?.trim() ? new RegExp(escaped(value.trim()), "i") : undefined;
const identifier = (id: string) => Types.ObjectId.isValid(id) && id.length === 24
  ? { _id: new Types.ObjectId(id) }
  : { number: id };

async function nextNumber(prefix: "INC" | "REQ" | "CHG", digits: number) {
  const counter = await Counter.findOneAndUpdate(
    { name: prefix },
    { $inc: { value: 1 }, $setOnInsert: { name: prefix } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  return `${prefix}${String(counter.value).padStart(digits, "0")}`;
}

export async function listIncidents(filters: Filters = {}) {
  const query: Record<string, unknown> = {};
  if (filters.state && filters.state !== "All") query.state = filters.state;
  if (filters.priority && filters.priority !== "All") query.priority = filters.priority;
  const q = search(filters.q);
  if (q) query.$or = [{ number: q }, { shortDescription: q }, { caller: q }, { assignedTo: q }];
  return Incident.find(query).sort({ updatedAt: -1 }).limit(200).lean();
}

export async function getIncident(id: string) {
  const incident = await Incident.findOne(identifier(id)).lean();
  if (!incident) throw new ServiceError("Incident not found", 404);
  return incident;
}

export async function createIncident(input: z.infer<typeof createIncidentSchema>) {
  const number = await nextNumber("INC", 7);
  return Incident.create({ ...input, number });
}

export async function updateIncident(id: string, input: z.infer<typeof updateIncidentSchema>) {
  const { comment, ...fields } = input;
  const update: Record<string, unknown> = {};
  const setFields = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  if (Object.keys(setFields).length) update.$set = setFields;
  if (comment) update.$push = { comments: { body: comment, author: "Jordan Davis", createdAt: new Date() } };
  if (!Object.keys(update).length) throw new ServiceError("Provide at least one field to update");
  const incident = await Incident.findOneAndUpdate(identifier(id), update, { new: true, runValidators: true }).lean();
  if (!incident) throw new ServiceError("Incident not found", 404);
  return incident;
}

export async function deleteIncident(id: string) {
  const incident = await Incident.findOneAndDelete(identifier(id)).lean();
  if (!incident) throw new ServiceError("Incident not found", 404);
  return { deleted: true, number: incident.number };
}

export async function listRequests(filters: Filters = {}) {
  const query: Record<string, unknown> = {};
  if (filters.state && filters.state !== "All") query.state = filters.state;
  if (filters.approvalState && filters.approvalState !== "All") query.approvalState = filters.approvalState;
  const q = search(filters.q);
  if (q) query.$or = [{ number: q }, { itemName: q }, { requestedFor: q }, { requestedBy: q }];
  return ServiceRequest.find(query).sort({ createdAt: -1 }).limit(200).lean();
}

export async function getRequest(id: string) {
  const request = await ServiceRequest.findOne(identifier(id)).lean();
  if (!request) throw new ServiceError("Request not found", 404);
  return request;
}

export async function createRequest(input: z.infer<typeof createRequestSchema>) {
  const catalogItem = Types.ObjectId.isValid(input.catalogItemId) && input.catalogItemId.length === 24
    ? await CatalogItem.findById(input.catalogItemId).lean()
    : await CatalogItem.findOne({ slug: input.catalogItemId }).lean();
  if (!catalogItem || !catalogItem.active) throw new ServiceError("Catalog item is unavailable", 404);
  const number = await nextNumber("REQ", 7);
  return ServiceRequest.create({
    ...input,
    catalogItemId: catalogItem._id,
    itemName: catalogItem.name,
    number,
    state: catalogItem.approvalRequired ? "Pending" : "Approved",
    approvalState: catalogItem.approvalRequired ? "Requested" : "Approved",
    approvedBy: catalogItem.approvalRequired ? "" : "Jordan Davis",
    approvedAt: catalogItem.approvalRequired ? null : new Date(),
  });
}

export async function decideRequest(id: string, input: z.infer<typeof decisionSchema>) {
  const current = await ServiceRequest.findOne(identifier(id)).lean();
  if (!current) throw new ServiceError("Request not found", 404);
  const approved = input.decision === "approve";
  const request = await ServiceRequest.findOneAndUpdate(
    { ...identifier(id), approvalState: "Requested" },
    {
      $set: {
        state: approved ? "Approved" : "Rejected",
        approvalState: approved ? "Approved" : "Rejected",
        approvalNotes: input.notes,
        approvedBy: input.actor,
        approvedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!request) throw new ServiceError("This request already has a decision", 409);
  return request;
}

export async function updateRequest(id: string, input: z.infer<typeof updateRequestSchema>) {
  const current = await ServiceRequest.findOne(identifier(id)).lean();
  if (!current) throw new ServiceError("Request not found", 404);
  if (input.state === "Fulfilled" && current.approvalState !== "Approved") {
    throw new ServiceError("Only approved requests can be fulfilled", 409);
  }
  if (input.state && input.state !== "Fulfilled" && input.state !== current.state) {
    throw new ServiceError("Use the approval action to change a request decision", 409);
  }
  const request = await ServiceRequest.findOneAndUpdate(
    identifier(id),
    { $set: Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) },
    { new: true, runValidators: true },
  ).lean();
  if (!request) throw new ServiceError("Request not found", 404);
  return request;
}

export async function deleteRequest(id: string) {
  const request = await ServiceRequest.findOneAndDelete(identifier(id)).lean();
  if (!request) throw new ServiceError("Request not found", 404);
  return { deleted: true, number: request.number };
}

export async function listChanges(filters: Filters = {}) {
  const query: Record<string, unknown> = {};
  if (filters.state && filters.state !== "All") query.state = filters.state;
  if (filters.approvalState && filters.approvalState !== "All") query.approvalState = filters.approvalState;
  const q = search(filters.q);
  if (q) query.$or = [{ number: q }, { shortDescription: q }, { requestedBy: q }, { assignmentGroup: q }];
  return ChangeRequest.find(query).sort({ startDate: 1 }).limit(200).lean();
}

export async function createChange(input: z.infer<typeof createChangeSchema>) {
  const number = await nextNumber("CHG", 7);
  return ChangeRequest.create({ ...input, number });
}

export async function decideChange(id: string, input: z.infer<typeof decisionSchema>) {
  const current = await ChangeRequest.findOne(identifier(id)).lean();
  if (!current) throw new ServiceError("Change request not found", 404);
  const approved = input.decision === "approve";
  const change = await ChangeRequest.findOneAndUpdate(
    { ...identifier(id), approvalState: "Requested" },
    {
      $set: {
        state: approved ? "Scheduled" : "Rejected",
        approvalState: approved ? "Approved" : "Rejected",
        approvalNotes: input.notes,
        approvedBy: input.actor,
        approvedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!change) throw new ServiceError("This change already has a decision", 409);
  return change;
}

export async function updateChange(id: string, input: z.infer<typeof updateChangeSchema>) {
  const current = await ChangeRequest.findOne(identifier(id)).lean();
  if (!current) throw new ServiceError("Change request not found", 404);
  const startDate = input.startDate ?? current.startDate;
  const endDate = input.endDate ?? current.endDate;
  if (endDate <= startDate) throw new ServiceError("End date must be after start date");
  if (["Scheduled", "Implement", "Review", "Closed"].includes(input.state ?? "") && current.approvalState !== "Approved") {
    throw new ServiceError("A change must be approved before it can be scheduled or implemented", 409);
  }
  if (input.state === "Rejected" && current.approvalState !== "Rejected") {
    throw new ServiceError("Use the approval action to reject a change", 409);
  }
  const change = await ChangeRequest.findOneAndUpdate(
    identifier(id),
    { $set: Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) },
    { new: true, runValidators: true },
  ).lean();
  if (!change) throw new ServiceError("Change request not found", 404);
  return change;
}

export async function deleteChange(id: string) {
  const change = await ChangeRequest.findOneAndDelete(identifier(id)).lean();
  if (!change) throw new ServiceError("Change request not found", 404);
  return { deleted: true, number: change.number };
}

export async function listCatalog(filters: Filters = {}) {
  const query: Record<string, unknown> = { active: true };
  if (filters.category && filters.category !== "All") query.category = filters.category;
  const q = search(filters.q);
  if (q) query.$or = [{ name: q }, { description: q }, { category: q }];
  return CatalogItem.find(query).sort({ category: 1, name: 1 }).limit(100).lean();
}

export async function listAssets(filters: Filters = {}) {
  const query: Record<string, unknown> = {};
  if (filters.class && filters.class !== "All") query.class = filters.class;
  if (filters.status && filters.status !== "All") query.status = filters.status;
  const q = search(filters.q);
  if (q) query.$or = [{ assetTag: q }, { name: q }, { assignedTo: q }, { serialNumber: q }, { location: q }];
  return Asset.find(query).sort({ assetTag: 1 }).limit(300).lean();
}

export async function getAsset(id: string) {
  const asset = await Asset.findOne(identifier(id)).lean();
  if (!asset) throw new ServiceError("Asset not found", 404);
  return asset;
}

export async function updateAsset(id: string, input: z.infer<typeof updateAssetSchema>) {
  const asset = await Asset.findOneAndUpdate(
    identifier(id),
    { $set: Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) },
    { new: true, runValidators: true },
  ).lean();
  if (!asset) throw new ServiceError("Asset not found", 404);
  return asset;
}

export async function dashboardSummary() {
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const [openIncidents, totalIncidents, waitingRequests, approvedRequests, scheduledChanges, changesThisWeek, recentIncidents] = await Promise.all([
    Incident.countDocuments({ state: { $nin: ["Resolved", "Closed"] } }),
    Incident.countDocuments(),
    ServiceRequest.countDocuments({ approvalState: "Requested" }),
    ServiceRequest.countDocuments({ approvalState: "Approved" }),
    ChangeRequest.countDocuments({ state: { $in: ["Scheduled", "Implement"] } }),
    ChangeRequest.countDocuments({ startDate: { $gte: weekStart, $lt: weekEnd }, state: { $nin: ["Closed", "Rejected"] } }),
    Incident.find().sort({ updatedAt: -1 }).limit(5).lean(),
  ]);
  return { openIncidents, totalIncidents, waitingRequests, approvedRequests, scheduledChanges, changesThisWeek, recentIncidents };
}
