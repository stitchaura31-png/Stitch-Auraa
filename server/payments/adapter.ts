/**
 * Payment adapter interface so Stitch Auraa can plug in a Pakistan-compatible
 * payment gateway later (e.g., Safepay, PayFast, JazzCash, EasyPaisa, or bank API)
 * without changing checkout or order persistence logic.
 */

export type PaymentProviderId = 'bank_transfer';

export type PaymentStatus =
  | 'awaiting_confirmation'
  | 'instructions_sent'
  | 'paid'
  | 'refunded'
  | 'cancelled';

export interface PaymentIntentInput {
  orderRef: string;
  amountEur: number;
  customerEmail: string;
  customerName: string;
}

export interface PaymentIntentResult {
  provider: PaymentProviderId;
  methodLabel: 'Bank Transfer / Order Request';
  status: PaymentStatus;
  instructions: string;
  redirectUrl: null;
}

export interface PaymentAdapter {
  readonly id: PaymentProviderId;
  readonly label: 'Bank Transfer / Order Request';
  readonly description: string;
  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
}

export const BankTransferAdapter: PaymentAdapter = {
  id: 'bank_transfer',
  label: 'Bank Transfer / Order Request',
  description:
    'No card details are collected online. Submit your order request and Stitch Auraa will confirm availability, shipping, and bank transfer details directly by email or WhatsApp.',
  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    return {
      provider: 'bank_transfer',
      methodLabel: 'Bank Transfer / Order Request',
      status: 'awaiting_confirmation',
      instructions: `Order ${input.orderRef} (${input.amountEur.toFixed(2)} EUR) is saved as a Bank Transfer / Order Request. We will send final bank transfer details after confirming shipping costs.`,
      redirectUrl: null,
    };
  },
};

export function getActivePaymentAdapter(): PaymentAdapter {
  return BankTransferAdapter;
}
