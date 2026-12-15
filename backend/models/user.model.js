import mongoose from "mongoose";

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    provider: {
      type: String,
      enum: ["google", "github"],
      required: true,
    },
    providerId: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      set: (value) =>
        typeof value === "string" && value.trim()
          ? value.trim().toLowerCase()
          : undefined,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    avatarUrl: String,
    role: {
      type: String,
      enum: ["developer", "admin"],
      default: "developer",
    },
  },
  { timestamps: true },
);

userSchema.index({ provider: 1, providerId: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $type: "string" } },
  },
);

export const User = model("User", userSchema);
