"use client";
import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { MonoMagnetic } from "./clothingPrimitives";
import { parseNumericPrice, useSiteOrder } from "@/components/SiteOrderProvider";

export type FeaturedApparelProps = {
  title: string;
  products: {
    name: string;
    price: string;
    primaryImage: string;
    secondaryImage: string;
  }[];
  whatsappNumber?: string;
};

export const FeaturedApparel = ({ title, products = [], whatsappNumber }: FeaturedApparelProps) => {
  const order = useSiteOrder();

  useEffect(() => {
    if (order && whatsappNumber) order.setWhatsappNumber(whatsappNumber);
  }, [order, whatsappNumber]);

  return (
    <section id="collection" className="py-28 bg-white w-full text-zinc-950">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex justify-between items-end mb-20 border-b border-zinc-200 pb-8">
          <div>
            <p className="eyebrow text-[#8a8272] mb-4">The Collection</p>
            <h2 className="text-3xl md:text-5xl font-serif font-light tracking-tight">{title}</h2>
          </div>
          <MonoMagnetic
            as="a"
            href="#vip-access"
            strength={0.3}
            className="uppercase tracking-[0.25em] text-xs font-medium hover:opacity-60 transition-opacity border-b border-black pb-1 hidden md:inline-flex"
          >
            View All
          </MonoMagnetic>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-16">
          {products.map((product, index) => {
            const itemId = `clothing:${product.name}:${index}`;
            const qty = order?.getQuantity(itemId) ?? 0;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40, filter: "blur(6px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.9, delay: index * 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="group flex flex-col"
              >
                <div className="relative w-full aspect-[3/4] overflow-hidden mb-6 bg-zinc-100">
                  <span className="absolute top-4 left-4 z-10 text-xs tracking-widest text-white/80 font-light mix-blend-difference">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {/* Primary Image */}
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out group-hover:opacity-0"
                    style={{ backgroundImage: `url(${product.primaryImage})` }}
                  />
                  {/* Secondary Image */}
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-0 transition-all duration-[900ms] ease-in-out group-hover:opacity-100 group-hover:scale-[1.04]"
                    style={{ backgroundImage: `url(${product.secondaryImage})` }}
                  />
                </div>

                <div className="flex justify-between items-start gap-4">
                  <h3 className="font-serif text-lg tracking-wide">{product.name}</h3>
                  <p className="text-zinc-500 font-serif italic">{product.price}</p>
                </div>

                {order && (
                  <div className="mt-4">
                    {qty > 0 ? (
                      <div className="inline-flex items-center gap-3 border border-black px-3 py-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => order.updateQuantity(itemId, -1)}
                          aria-label={`Decrease ${product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-semibold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => order.updateQuantity(itemId, 1)}
                          aria-label={`Increase ${product.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          order.addItem({
                            id: itemId,
                            title: product.name,
                            price: parseNumericPrice(product.price),
                            priceDisplay: product.price,
                            category: "Apparel",
                          })
                        }
                        className="w-full border border-black py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:bg-black hover:text-white"
                      >
                        Add to Bag
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {order && order.totalCount > 0 && (
          <div className="mt-14 flex justify-center">
            <button
              type="button"
              onClick={() => order.setIsCartOpen(true)}
              className="inline-flex items-center gap-2.5 bg-black px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-zinc-800"
            >
              <ShoppingBag className="h-4 w-4" />
              Checkout Bag ({order.totalCount})
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
