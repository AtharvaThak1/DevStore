import mongoose from "mongoose";

const { Schema, model } = mongoose;

const appSchema = new Schema(
  {
    developerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    appSlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    packageName: {
      type: String,
      trim: true,
    },
    summary: {
      type: String,
      maxlength: 160,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      default: "Utilities",
    },
    iconUrl: String,
    screenshots: {
      type: [String],
      default: [],
    },
    latestReleaseId: {
      type: Schema.Types.ObjectId,
      ref: "Release",
      default: null,
    },
    totalDownloads: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["published", "draft", "removed"],
      default: "published",
    },
  },
  { timestamps: true },
);

appSchema.index({ appSlug: 1 }, { unique: true });
appSchema.index({ developerId: 1, createdAt: -1 });
appSchema.index({ status: 1, category: 1, totalDownloads: -1 });

export const App = model("App", appSchema);
