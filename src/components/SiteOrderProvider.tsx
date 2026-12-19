"use client";

import React, { createContext, useContext, useMemo, useState, type FormEvent } from "react";
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { submitSiteForm } from "@/lib/submitSiteForm";

export type CartItem = {
  id: string;
  title: string;
  price: number;
  priceDisplay: string;
  quantity: number;
  category?: string;
};

type SiteOrderContextValue = {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  currencySymbol: string;
  whatsappNumber: string;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "quantity">) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  getQuantity: (id: string) => number;
  setCurrencySymbol: (sym: string) => void;
  setWhatsappNumber: (phone: string) => void;
  buildWhatsAppUrl: (message: string) => string | null;
};

const SiteOrderContext = createContext<SiteOrderContextValue | null>(null);

export function parseNumericPrice(raw: unknown): number {
  if (typeof raw === "number" && !Number.isNaN(raw)) return raw;
  if (typeof raw !== "string") return 0;
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

export function cleanWhatsAppDigits(raw?: string | null): string {
  if (!raw) return "";
  return raw.replace(/[^0-9]/g, "");
}

function extractPhoneFromPuckData(puckData: any): string {
  const content = puckData?.content;
  if (!Array.isArray(content)) return "";

  // Priority 1: explicit whatsappNumber or FloatingWhatsApp phoneNumber
  for (const block of content) {
    const p = block?.props;
    if (!p) continue;
    if (typeof p.whatsappNumber === "string" && cleanWhatsAppDigits(p.whatsappNumber)) {
      return p.whatsappNumber;
    }
    if (/whatsapp/i.test(block.type || "") && typeof p.phoneNumber === "string" && cleanWhatsAppDigits(p.phoneNumber)) {
      return p.phoneNumber;
    }
  }

  // Priority 2: any phone / reservationPhone / phoneNumber on the page
  for (const block of content) {
    const p = block?.props;
    if (!p) continue;
    const candidate = p.phoneNumber || p.reservationPhone || p.phone;
    if (typeof candidate === "string" && cleanWhatsAppDigits(candidate).length >= 7) {
      return candidate;
    }
  }

  return "";
}

export function useSiteOrder() {
  return useContext(SiteOrderContext);
}

export function SiteOrderProvider({
  children,
  puckData,
  disableFloatingCart = false,
}: {
  children: React.ReactNode;
  puckData?: any;
  disableFloatingCart?: boolean;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [overridePhone, setOverridePhone] = useState("");

  // Checkout modal state
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completedMessage, setCompletedMessage] = useState<string | null>(null);

  const detectedPhone = useMemo(() => extractPhoneFromPuckData(puckData), [puckData]);
  const whatsappNumber = overridePhone || detectedPhone;

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const addItem = (item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const existing = prev.find((x) => x.id === item.id);
      if (existing) {
        return prev.map((x) => (x.id === item.id ? { ...x, quantity: x.quantity + 1 } : x));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    toast.success(`Added ${item.title}`, {
      action: {
        label: "View Order",
        onClick: () => setIsCartOpen(true),
      },
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const clearCart = () => setItems([]);

  const getQuantity = (id: string) => items.find((x) => x.id === id)?.quantity ?? 0;

  const buildWhatsAppUrl = (message: string): string | null => {
    const digits = cleanWhatsAppDigits(whatsappNumber);
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  };

  const formatOrderWhatsAppText = () => {
    const lines = [
      "Hello! I'd like to place an order:",
      "",
      ...items.map(
        (item) =>
          `• ${item.quantity}x ${item.title}${
            item.priceDisplay ? ` (${item.priceDisplay})` : ""
          }`
      ),
      "",
      ...(subtotal > 0 ? [`Total: ${currencySymbol}${subtotal.toFixed(2)}`] : []),
      ...(customerName.trim() ? [`Name: ${customerName.trim()}`] : []),
      ...(customerContact.trim() ? [`Contact: ${customerContact.trim()}`] : []),
      ...(orderNote.trim() ? [`Notes: ${orderNote.trim()}`] : []),
    ];
    return lines.join("\n");
  };

  const submitOrder = async (sendViaWhatsApp: boolean) => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const summaryItems = items.map((i) => ({
        title: i.title,
        quantity: i.quantity,
        price: i.priceDisplay || `${currencySymbol}${i.price}`,
        category: i.category,
      }));

      await submitSiteForm({
        blockType: "OrderCart",
        name: customerName.trim(),
        email: customerContact.includes("@") ? customerContact.trim() : undefined,
        payload: {
          contact: customerContact.trim(),
          note: orderNote.trim(),
          items: summaryItems,
          total: subtotal > 0 ? `${currencySymbol}${subtotal.toFixed(2)}` : undefined,
          sentViaWhatsApp: sendViaWhatsApp,
        },
      });

      const waUrl = sendViaWhatsApp ? buildWhatsAppUrl(formatOrderWhatsAppText()) : null;
      if (waUrl) {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }

      setCompletedMessage(
        waUrl
          ? "Order saved! Opening WhatsApp with your itemized order."
          : "Order saved! We've received your request and will confirm shortly."
      );
      clearCart();
      setCustomerName("");
      setCustomerContact("");
      setOrderNote("");
      toast.success("Order submitted!");
    } catch {
      toast.error("Could not submit order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitOrder(Boolean(cleanWhatsAppDigits(whatsappNumber)));
  };

  return (
    <SiteOrderContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        currencySymbol,
        whatsappNumber,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getQuantity,
        setCurrencySymbol,
        setWhatsappNumber: setOverridePhone,
        buildWhatsAppUrl,
      }}
    >
      {children}

      {/* Bottom-left Floating Order Bar — never collides with bottom-right WhatsApp/Export buttons */}
      {!disableFloatingCart && totalCount > 0 && (
        <button
          type="button"
          onClick={() => {
            setCompletedMessage(null);
            setIsCartOpen(true);
          }}
          className="fixed bottom-5 left-5 z-[9990] flex items-center gap-3 rounded-full border border-white/15 bg-zinc-950/95 px-5 py-3 text-sm font-semibold text-white shadow-2xl backdrop-blur-md transition-transform hover:scale-105"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-zinc-950">
            {totalCount}
          </span>
          <span>Your Order</span>
          {subtotal > 0 && (
            <span className="text-emerald-400">
              · {currencySymbol}
              {subtotal.toFixed(2)}
            </span>
          )}
        </button>
      )}

      {/* Order & WhatsApp Checkout Modal */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-zinc-900 p-6 text-white shadow-2xl md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              aria-label="Close order drawer"
              className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {completedMessage ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto mb-3 h-11 w-11 text-emerald-400" />
                <h3 className="text-xl font-bold">Order Received</h3>
                <p className="mt-2 text-sm text-zinc-400">{completedMessage}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedMessage(null);
                    setIsCartOpen(false);
                  }}
                  className="mt-6 rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-5 w-5 text-emerald-400" />
                  <h3 className="text-xl font-bold">Your Order ({totalCount})</h3>
                </div>

                {items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-400">
                    Your order is empty. Add items from the menu to get started.
                  </p>
                ) : (
                  <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
                    <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{item.title}</p>
                            {item.priceDisplay && (
                              <p className="text-xs text-zinc-400">{item.priceDisplay}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 hover:bg-white/10"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-medium">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 hover:bg-white/10"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="ml-1 text-zinc-500 hover:text-red-400"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {subtotal > 0 && (
                      <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm font-bold">
                        <span className="text-zinc-300">Estimated Total</span>
                        <span className="text-lg text-emerald-400">
                          {currencySymbol}
                          {subtotal.toFixed(2)}
                        </span>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your name *"
                        className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                      />
                      <input
                        type="text"
                        required
                        value={customerContact}
                        onChange={(e) => setCustomerContact(e.target.value)}
                        placeholder="Phone or email *"
                        className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Pickup time, delivery address, or special instructions..."
                      className="w-full resize-none rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                    />

                    <div className="flex flex-col gap-2.5 pt-1">
                      {cleanWhatsAppDigits(whatsappNumber) ? (
                        <>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
                          >
                            <MessageCircle className="h-4 w-4" />
                            {submitting ? "Sending…" : "Save & Send Order on WhatsApp"}
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => submitOrder(false)}
                            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10 disabled:opacity-60"
                          >
                            Submit Order Only (without WhatsApp)
                          </button>
                        </>
                      ) : (
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full rounded-xl bg-white py-3 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
                        >
                          {submitting ? "Submitting…" : "Submit Order"}
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </SiteOrderContext.Provider>
  );
}
