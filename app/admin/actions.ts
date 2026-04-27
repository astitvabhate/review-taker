"use server";

import { revalidatePath } from "next/cache";

import { requireAdminSession } from "@/lib/auth";
import { connectToDatabase, isDatabaseConnectionError } from "@/lib/db";
import { Restaurant } from "@/lib/models/Restaurant";
import { restaurantSchema } from "@/lib/validators";

function normalizeFormData(formData: FormData) {
  return {
    name: String(formData.get("name") || "").trim(),
    slug: String(formData.get("slug") || "")
      .trim()
      .toLowerCase(),
    googleReviewUrl: String(formData.get("googleReviewUrl") || "").trim(),
    placeId: String(formData.get("placeId") || "").trim(),
    isActive: formData.get("isActive") === "on"
  };
}

async function ensureDatabaseConnection() {
  try {
    await connectToDatabase();
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      throw new Error("MongoDB is unavailable. Start the database and try again.");
    }

    throw error;
  }
}

export async function createRestaurantAction(formData: FormData) {
  await requireAdminSession();
  await ensureDatabaseConnection();

  const parsed = restaurantSchema.safeParse(normalizeFormData(formData));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid restaurant values.");
  }

  await Restaurant.create(parsed.data);
  revalidatePath("/admin");
}

export async function updateRestaurantAction(formData: FormData) {
  await requireAdminSession();
  await ensureDatabaseConnection();

  const id = String(formData.get("id") || "");
  const parsed = restaurantSchema.safeParse(normalizeFormData(formData));
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid restaurant values.");
  }

  await Restaurant.findByIdAndUpdate(id, parsed.data, {
    runValidators: true
  });
  revalidatePath("/admin");
}
