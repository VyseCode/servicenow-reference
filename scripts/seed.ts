import { connectToDatabase } from "../lib/db";
import { Asset } from "../lib/models/asset";
import { CatalogItem } from "../lib/models/catalog-item";
import { ChangeRequest } from "../lib/models/change-request";
import { Counter } from "../lib/models/counter";
import { Incident } from "../lib/models/incident";
import { ServiceRequest } from "../lib/models/service-request";
import { assetSeed, catalogSeed, changeSeed, incidentSeed, requestSeed } from "../lib/seed-data";
import mongoose from "mongoose";

async function seed() {
  await connectToDatabase();

  for (const item of catalogSeed) {
    await CatalogItem.updateOne({ slug: item.slug }, { $setOnInsert: item }, { upsert: true });
  }
  const catalogIds = new Map(
    (await CatalogItem.find({ slug: { $in: catalogSeed.map((item) => item.slug) } }).select("_id slug").lean())
      .map((item) => [item.slug, item._id]),
  );

  for (const incident of incidentSeed) {
    await Incident.updateOne({ number: incident.number }, { $setOnInsert: incident }, { upsert: true });
  }
  for (const request of requestSeed) {
    const { itemSlug, ...fields } = request;
    const catalogItemId = catalogIds.get(itemSlug);
    if (!catalogItemId) throw new Error(`Missing seeded catalog item: ${itemSlug}`);
    await ServiceRequest.updateOne(
      { number: request.number },
      { $setOnInsert: { ...fields, catalogItemId } },
      { upsert: true },
    );
  }
  for (const change of changeSeed) {
    await ChangeRequest.updateOne({ number: change.number }, { $setOnInsert: change }, { upsert: true });
  }
  for (const asset of assetSeed) {
    await Asset.updateOne({ assetTag: asset.assetTag }, { $setOnInsert: asset }, { upsert: true });
  }
  for (const [name, value] of [["INC", 10924], ["REQ", 10817], ["CHG", 31840]] as const) {
    await Counter.updateOne({ name }, { $setOnInsert: { name, value } }, { upsert: true });
  }

  const counts = {
    incidents: await Incident.estimatedDocumentCount(),
    requests: await ServiceRequest.estimatedDocumentCount(),
    changes: await ChangeRequest.estimatedDocumentCount(),
    catalogItems: await CatalogItem.estimatedDocumentCount(),
    assets: await Asset.estimatedDocumentCount(),
  };
  console.log(`Seed complete (insert-only): ${JSON.stringify(counts)}`);
}

seed()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
