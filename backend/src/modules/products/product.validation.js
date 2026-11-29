import { z } from "zod";

const imageUrl = z.string().max(2000).refine(
  (value) => {
    if (value === "") return true;

    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  },
  "A valid HTTPS image URL is required"
);

export const productSchema = z.object({
  name: z.string().trim().min(1).max(200),

  sku: z.string().trim().max(100),

  shortDescription: z.string().max(1000),

  description: z.string().max(20000),

  regularPrice: z.number().finite().min(0).max(10000000),

  salePrice: z.number().finite().min(0).max(10000000),

  stock: z.number().int().min(0).max(1000000),

  trackStock: z.boolean(),

  mainImage: imageUrl,

  gallery: z.array(imageUrl).max(20),

  benefits: z.array(
    z.string().trim().min(1).max(500)
  ).max(30),

  features: z.array(
    z.string().trim().min(1).max(500)
  ).max(30),

  buttonText: z.string().trim().min(1).max(100),

  stockText: z.string().max(200),

  minQuantity: z.number().int().min(1).max(100),

  maxQuantity: z.number().int().min(1).max(100),

  isActive: z.boolean(),

}).partial().strict();
