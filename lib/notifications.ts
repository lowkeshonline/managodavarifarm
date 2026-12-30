import "server-only";
import {
  formatDateTime,
  formatINR,
  formatPhoneDisplay,
  packLabel,
  PAYMENT_STATUS_LABELS,
  ORDER_STATUS_LABELS,
} from "@/lib/format";
import type { OrderWithDetails, SupportQuery } from "@/lib/types";

const NOTIFY_TIMEOUT_MS = 5000;

interface NotificationConfig {
  whatsappPhone: string;
  whatsappApiKey: string;
  telegramBotToken: string;
  telegramChatId: string;
}

function getConfig(): NotificationConfig {
  return {
    whatsappPhone: process.env.NOTIFY_WHATSAPP_PHONE?.trim() ?? "",
    whatsappApiKey: process.env.NOTIFY_WHATSAPP_API_KEY?.trim() ?? "",
    telegramBotToken: process.env.NOTIFY_TELEGRAM_BOT_TOKEN?.trim() ?? "",
    telegramChatId: process.env.NOTIFY_TELEGRAM_CHAT_ID?.trim() ?? "",
  };
}

function mapsUrl(order: OrderWithDetails): string {
  return `https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`;
}

function deliveryLabel(order: OrderWithDetails): string {
  return order.deliveryFeePaise === 0
    ? "FREE"
    : formatINR(order.deliveryFeePaise);
}

function itemLine(order: OrderWithDetails, index: number): string {
  const item = order.items[index];
  return `${item.productName} (${packLabel(item.packSize)}) × ${item.quantity} — ${formatINR(item.lineTotalPaise)}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Structured plain-text summary for WhatsApp. */
export function buildNewOrderMessage(order: OrderWithDetails): string {
  const lines = [
    `🚚 *New Order* — ${order.orderNumber}`,
    `🕒 ${formatDateTime(order.createdAt)}`,
    "",
    "👤 *Customer*",
    order.customerName,
    `📞 ${formatPhoneDisplay(order.customerPhone)}`,
    `🏠 ${order.deliveryAddress}`,
    `📍 Google Maps: ${mapsUrl(order)}`,
  ];
  if (order.notes) lines.push(`📝 Note: ${order.notes}`);

  lines.push(
    "",
    "🛒 *Items*",
    ...order.items.map((_, index) => `• ${itemLine(order, index)}`),
    "",
    `Subtotal: ${formatINR(order.subtotalPaise)}`,
    `Delivery: ${deliveryLabel(order)}`,
    `💰 *Total: ${formatINR(order.totalPaise)}*`,
    ...(order.payment?.transactionRef
      ? [`🧾 UTR: ${order.payment.transactionRef}`]
      : []),
    `💳 Payment: ${PAYMENT_STATUS_LABELS[order.paymentStatus]}`,
    `📦 Order status: ${ORDER_STATUS_LABELS[order.orderStatus]}`,
  );
  return lines.join("\n");
}

/** Formatted Telegram HTML message with a clickable Google Maps location link. */
export function buildNewOrderTelegramMessage(order: OrderWithDetails): string {
  const lines = [
    `🚚 <b>New Order</b> — <code>${escapeHtml(order.orderNumber)}</code>`,
    `🕒 <i>${escapeHtml(formatDateTime(order.createdAt))}</i>`,
    "",
    "<b>👤 Customer</b>",
    escapeHtml(order.customerName),
    `📞 ${escapeHtml(formatPhoneDisplay(order.customerPhone))}`,
    `🏠 ${escapeHtml(order.deliveryAddress)}`,
    `📍 <a href="${escapeHtml(mapsUrl(order))}">Open location in Google Maps</a>`,
  ];
  if (order.notes) {
    lines.push(`📝 <b>Note:</b> ${escapeHtml(order.notes)}`);
  }

  lines.push(
    "",
    "<b>🛒 Items</b>",
    ...order.items.map(
      (_, index) => `• ${escapeHtml(itemLine(order, index))}`,
    ),
    "",
    `Subtotal: ${formatINR(order.subtotalPaise)}`,
    `Delivery: ${deliveryLabel(order)}`,
    `<b>💰 Total: ${formatINR(order.totalPaise)}</b>`,
    ...(order.payment?.transactionRef
      ? [`🧾 UTR: <code>${escapeHtml(order.payment.transactionRef)}</code>`]
      : []),
    `💳 Payment: ${escapeHtml(PAYMENT_STATUS_LABELS[order.paymentStatus])}`,
    `📦 Order status: ${escapeHtml(ORDER_STATUS_LABELS[order.orderStatus])}`,
  );
  return lines.join("\n");
}

async function sendWhatsApp(config: NotificationConfig, text: string): Promise<void> {
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("phone", config.whatsappPhone);
  url.searchParams.set("text", text);
  url.searchParams.set("apikey", config.whatsappApiKey);

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
  });
  const body = await response.text().catch(() => "");
  if (!response.ok) {
    throw new Error(`CallMeBot responded with HTTP ${response.status}: ${body.slice(0, 160)}`);
  }
  if (/\b(error|invalid|failed|unauthori[sz]ed)\b/i.test(body)) {
    throw new Error(`CallMeBot rejected the message: ${body.slice(0, 160)}`);
  }
}

async function sendTelegram(config: NotificationConfig, text: string): Promise<void> {
  const response = await fetch(
    `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.telegramChatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Telegram responded with HTTP ${response.status}${detail ? `: ${detail.slice(0, 160)}` : ""}`,
    );
  }
}

/**
 * Alerts the farm team once a customer submits their payment UTR. Tries
 * WhatsApp (free CallMeBot API) first when configured, then falls back to a
 * Telegram bot. Failures are logged and never affect the submission.
 */
export async function notifyNewOrder(order: OrderWithDetails): Promise<void> {
  const config = getConfig();

  const hasWhatsApp = Boolean(config.whatsappPhone && config.whatsappApiKey);
  const hasTelegram = Boolean(config.telegramBotToken && config.telegramChatId);

  if (hasWhatsApp) {
    try {
      await sendWhatsApp(config, buildNewOrderMessage(order));
      return;
    } catch (error) {
      console.error("[notifications] WhatsApp new-order alert failed:", error);
    }
  }

  if (hasTelegram) {
    try {
      await sendTelegram(config, buildNewOrderTelegramMessage(order));
      return;
    } catch (error) {
      console.error("[notifications] Telegram new-order alert failed:", error);
    }
  }

  if (!hasWhatsApp && !hasTelegram) {
    console.info("[notifications] No alert channel configured; skipping new-order alert.");
  }
}

/** Formatted Telegram HTML message for a new support query. */
export function buildSupportTelegramMessage(query: SupportQuery): string {
  return [
    "🆘 <b>New Support Message</b>",
    `🕒 <i>${escapeHtml(formatDateTime(query.createdAt))}</i>`,
    "",
    `<b>📨 Subject:</b> ${escapeHtml(query.subject)}`,
    "",
    "<b>👤 Customer</b>",
    escapeHtml(query.name),
    `📞 ${escapeHtml(formatPhoneDisplay(query.phone))}`,
    "",
    "<b>💬 Message</b>",
    escapeHtml(query.message),
    "",
    `🆔 <code>${escapeHtml(query.id)}</code>`,
  ].join("\n");
}

/** Sends the new support message to the farm's Telegram bot. Errors are logged only. */
export async function notifySupportQuery(query: SupportQuery): Promise<void> {
  const config = getConfig();
  const hasTelegram = Boolean(config.telegramBotToken && config.telegramChatId);

  if (!hasTelegram) {
    console.info("[notifications] Telegram not configured; skipping support alert.");
    return;
  }

  try {
    await sendTelegram(config, buildSupportTelegramMessage(query));
  } catch (error) {
    console.error("[notifications] Telegram support alert failed:", error);
  }
}
