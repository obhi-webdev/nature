import { createHash } from "node:crypto";

import TrackingSettings from "./tracking.model.js";
import { decryptToken } from "./tracking.crypto.js";

const hash = value =>
  createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");

export function purchaseEventId(orderId) {
  return `purchase_${orderId}`;
}

export async function sendPurchaseEvent(order, req) {
  try {
    const settings = await TrackingSettings.findOne({
      key: "meta"
    }).select("+encryptedToken");

    if (
      !settings?.capiEnabled ||
      !settings.pixelId ||
      !settings.encryptedToken ||
      !settings.events.Purchase
    ) {
      return { sent: false, reason: "disabled" };
    }

    if (req.cookies?.arisha_marketing_consent !== "granted") {
      return { sent: false, reason: "no_consent" };
    }

    const token = decryptToken(settings.encryptedToken);

    const version =
      process.env.META_GRAPH_VERSION || "v25.0";

    if (!/^v\d+\.\d+$/.test(version)) {
      return { sent: false, reason: "invalid_api_version" };
    }

    if (!/^\d{5,30}$/.test(settings.pixelId)) {
      return { sent: false, reason: "invalid_pixel" };
    }

    const origin = process.env.FRONTEND_URL
      || "http://localhost:5173";

    const sourceUrl = new URL("/checkout", origin);

    const userData = {
      client_user_agent:
        String(req.get("user-agent") || "").slice(0, 1000),
    };

    if (!userData.client_user_agent) {
      return { sent: false, reason: "missing_user_agent" };
    }

    const phone = order.customer.phone.replace(/\D/g, "");

    if (/^01\d{9}$/.test(phone)) {
      userData.ph = [hash("88" + phone)];
    }

    if (order.customer.email) {
      userData.em = [hash(order.customer.email)];
    }

    const payload = {
      data: [{
        event_name: "Purchase",
        event_time: Math.floor(
          new Date(order.createdAt).getTime() / 1000
        ),
        event_id: purchaseEventId(order.orderId),
        action_source: "website",
        event_source_url: sourceUrl.href,

        user_data: userData,

        custom_data: {
          currency: "BDT",
          value: order.pricing.subtotal,
          content_type: "product",
          content_ids: [
            String(order.product.productId)
          ],
          contents: [{
            id: String(order.product.productId),
            quantity: order.product.quantity,
            item_price: order.product.unitPrice
          }],
          num_items: order.product.quantity,
          order_id: order.orderId
        }
      }],

      ...(settings.testEventCode
        ? { test_event_code: settings.testEventCode }
        : {})
    };

    const response = await fetch(
      `https://graph.facebook.com/${version}/${settings.pixelId}/events`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000)
      }
    );

    const result = await response.json();

    const sent =
      response.ok && result.events_received > 0;

    console.log(
      "Meta CAPI Purchase:",
      sent ? "ACCEPTED" : "FAILED"
    );

    return { sent };

  } catch {
    console.error("Meta CAPI Purchase dispatch failed");
    return { sent: false, reason: "dispatch_error" };
  }
}
