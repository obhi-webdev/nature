import WebsiteSettings from "./settings.model.js";

export async function getSettings(session = null) {
  let query = WebsiteSettings.findOne({
    key: "website"
  });

  if (session) {
    query = query.session(session);
  }

  const existing = await query;

  if (existing) return existing;

  return new WebsiteSettings({
    key: "website"
  });
}

export function getDeliveryZones(settings) {
  if (Array.isArray(settings.deliveryZones)) {
    return settings.deliveryZones.map(zone => ({
      id: zone.id,
      name: zone.name,
      charge: zone.charge,
      enabled: zone.enabled,
    }));
  }

  return [
    {
      id: "inside_dhaka",
      name: "ঢাকার ভিতরে",
      charge: settings.delivery.insideDhaka,
      enabled: true,
    },
    {
      id: "outside_dhaka",
      name: "ঢাকার বাইরে",
      charge: settings.delivery.outsideDhaka,
      enabled: true,
    },
  ];
}

export function publicSettings(settings) {
  return {
    brandName: settings.brandName,
    logo: settings.logo,
    favicon: settings.favicon,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    address: settings.address,
    facebookUrl: settings.facebookUrl,
    instagramUrl: settings.instagramUrl,
    delivery: settings.delivery,
    deliveryZones: getDeliveryZones(settings),
    codEnabled: settings.codEnabled,
    primaryColor: settings.primaryColor,
    announcement: settings.announcement,
    announcementEnabled: settings.announcementEnabled,
    copyright: settings.copyright,
  };
}
