import { model, models, Schema } from "mongoose";

const counterSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    value: { type: Number, required: true, min: 0 },
  },
  { versionKey: false },
);

export const Counter = models.Counter || model("Counter", counterSchema);
