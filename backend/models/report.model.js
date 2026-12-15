import mongoose from "mongoose";

const { Schema, model } = mongoose;

const reportSchema = new Schema(
  {
    appId: {
      type: Schema.Types.ObjectId,
      ref: "App",
      required: true,
    },
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reason: {
      type: String,
      enum: ["malware", "broken_link", "copyright", "other"],
      required: true,
    },
    details: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["open", "reviewed", "resolved"],
      default: "open",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ appId: 1 });

export const Report = model("Report", reportSchema);
