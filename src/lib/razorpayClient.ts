"use client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, cb: (res: any) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export async function openRazorpayCheckout({
  keyId,
  orderId,
  amount,
  currency = "INR",
  siteName,
  email,
  description = "One-time site publish & export unlock",
  onSuccess,
  onFailure,
  onDismiss,
}: {
  keyId: string;
  orderId: string;
  amount: number;
  currency?: string;
  siteName: string;
  email?: string;
  description?: string;
  onSuccess: (response: RazorpaySuccessResponse) => void | Promise<void>;
  onFailure?: (message: string) => void;
  onDismiss?: () => void;
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    onFailure?.("Could not load Razorpay Checkout. Check your network connection.");
    return;
  }

  const rzp = new window.Razorpay({
    key: keyId,
    amount,
    currency,
    name: "Puck Platform",
    description: `${description} (/${siteName})`,
    order_id: orderId,
    prefill: email ? { email } : undefined,
    theme: { color: "#e11d48" },
    modal: {
      ondismiss: () => onDismiss?.(),
    },
    handler: (response: RazorpaySuccessResponse) => {
      onSuccess(response);
    },
  });

  rzp.on("payment.failed", (resp: any) => {
    onFailure?.(resp?.error?.description || "Payment failed. Please try again.");
  });

  rzp.open();
}
