import mongoose from "mongoose";

const { Schema, model } = mongoose;

function isValidHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

const releaseSchema = new Schema(
  {
    appId: {
      type: Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },
    version: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    changelog: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    minAndroidVersion: {
      type: String,
      trim: true,
      default: "8.0",
    },
    downloadUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      validate: {
        validator: isValidHttpsUrl,
        message: "Download link must be a valid https:// URL",
      },
    },
    sizeBytes: {
      type: Number,
      default: null,
      validate: {
        validator: (value) =>
          value === null || (Number.isInteger(value) && value > 0),
        message: "sizeBytes must be a positive whole number or null",
      },
    },
    downloadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

releaseSchema.index({ appId: 1, version: 1 }, { unique: true });

export const Release = model("Release", releaseSchema);
