import type { CommsChannel } from "../core/types.js";

export const COMMS_PRESET_VENDORS = [
  "sendgrid",
  "postmark",
  "mailgun",
  "resend",
  "twilio",
  "vonage",
  "meta_whatsapp",
  "memory",
] as const;

export type CommsPresetVendor = (typeof COMMS_PRESET_VENDORS)[number];

export type CommsPresetVendorMeta = {
  id: CommsPresetVendor;
  label: string;
  channels: CommsChannel[];
  factory: string;
  exportPath: string;
};

export const COMMS_PRESET_VENDOR_CATALOG: readonly CommsPresetVendorMeta[] = [
  {
    id: "sendgrid",
    label: "SendGrid",
    channels: ["email"],
    factory: "createSendGridEmailDriver",
    exportPath: "@eristack/messaging/comms/sendgrid",
  },
  {
    id: "postmark",
    label: "Postmark",
    channels: ["email"],
    factory: "createPostmarkEmailDriver",
    exportPath: "@eristack/messaging/comms/postmark",
  },
  {
    id: "mailgun",
    label: "Mailgun",
    channels: ["email"],
    factory: "createMailgunEmailDriver",
    exportPath: "@eristack/messaging/comms/mailgun",
  },
  {
    id: "resend",
    label: "Resend",
    channels: ["email"],
    factory: "createResendEmailDriver",
    exportPath: "@eristack/messaging/comms/resend",
  },
  {
    id: "twilio",
    label: "Twilio",
    channels: ["sms", "whatsapp"],
    factory: "createTwilioDriver",
    exportPath: "@eristack/messaging/comms/twilio",
  },
  {
    id: "vonage",
    label: "Vonage (Nexmo)",
    channels: ["sms"],
    factory: "createVonageSmsDriver",
    exportPath: "@eristack/messaging/comms/vonage",
  },
  {
    id: "meta_whatsapp",
    label: "Meta WhatsApp Cloud",
    channels: ["whatsapp"],
    factory: "createMetaWhatsAppDriver",
    exportPath: "@eristack/messaging/comms/meta-whatsapp",
  },
] as const;

