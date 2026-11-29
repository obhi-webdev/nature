import { z } from "zod";

const httpsUrl = z.string().max(2000).refine(value => {
  if (!value) return true;

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Valid HTTPS URL required");

const phone = z.string().trim().max(20).refine(value =>
  !value || /^\+?[0-9]{10,15}$/.test(value),
  "Invalid phone number"
);

export const settingsSchema = z.object({
  brandName: z.string().trim().min(1).max(100),

  logo: httpsUrl,

  favicon: httpsUrl,

  phone,

  whatsapp: phone,

  email: z.union([
    z.string().email().max(254),
    z.literal("")
  ]),

  address: z.string().max(500),

  facebookUrl: httpsUrl,

  instagramUrl: httpsUrl,

  deliveryZones: z.array(z.object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
    name: z.string().trim().min(1).max(100),
    charge: z.number().finite().min(0).max(10000)
      .refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001),
    enabled: z.boolean(),
  }).strict()).max(100).refine(
    zones => new Set(zones.map(z => z.id)).size === zones.length,
    "Duplicate delivery zone IDs"
  ).refine(
    zones => new Set(zones.map(z => z.name.trim().toLowerCase())).size === zones.length,
    "Duplicate delivery zone names"
  ),

  delivery: z.object({
    insideDhaka: z.number().finite().min(0).max(10000),
    outsideDhaka: z.number().finite().min(0).max(10000),
  }).strict(),

  codEnabled: z.boolean(),

  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),

  announcement: z.string().max(300),

  announcementEnabled: z.boolean(),

  copyright: z.string().max(300),

}).partial().strict();
