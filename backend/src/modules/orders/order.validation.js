import { z } from "zod";

export const orderSchema = z.object({
  name: z.string().trim().min(2).max(100),

  phone: z.string().trim().regex(
    /^01[3-9]\d{8}$/,
    "Invalid Bangladesh mobile number"
  ),

  email: z.union([
    z.string().email().max(254),
    z.literal("")
  ]).optional().default(""),

  district: z.string().trim().min(2).max(100),

  address: z.string().trim().min(10).max(1000),

  postCode: z.string().trim().max(10)
    .optional().default(""),

  note: z.string().trim().max(500)
    .optional().default(""),

  quantity: z.number().int().min(1).max(100),

  deliveryZone: z.string()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/),

  quotedDeliveryCharge: z.number()
    .finite().min(0).max(10000).optional(),

}).strict();

export const orderUpdateSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
  ]).optional(),

  adminNote: z.string().max(2000).optional(),

}).strict();
