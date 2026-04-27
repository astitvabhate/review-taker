import { Schema, model, models, type InferSchemaType } from "mongoose";

const restaurantSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    googleReviewUrl: {
      type: String,
      required: true,
      trim: true
    },
    placeId: {
      type: String,
      trim: true,
      default: ""
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);
export type RestaurantDocument = InferSchemaType<typeof restaurantSchema> & {
  _id: string;
};

export type RestaurantRecord = {
  _id: string;
  name: string;
  slug: string;
  googleReviewUrl: string;
  placeId?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export const Restaurant =
  models.Restaurant || model("Restaurant", restaurantSchema);
