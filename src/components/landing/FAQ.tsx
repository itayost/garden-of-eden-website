"use client";

import { m, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { faqFor, type FaqBranchCopy } from "../../../content/landing-faq";

export function FAQ({ overrides, omit }: FaqBranchCopy = {}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const items = faqFor({ overrides, omit });

  const toggleItem = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 bg-paper">
      <div className="container mx-auto px-6">
        {/* Header */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm text-black/60 mb-2 block">שאלות נפוצות</span>
          <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
            יש לכם שאלה?
          </h2>
          <p className="text-black/60 max-w-md mx-auto">
            ריכזנו עבורכם את השאלות הנפוצות ביותר
          </p>
        </m.div>

        {/* FAQ Accordion */}
        <div className="max-w-3xl mx-auto space-y-4">
          {items.map((item, index) => (
            <m.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl border border-black/10 overflow-hidden"
            >
              <button
                id={`${item.id}-trigger`}
                onClick={() => toggleItem(index)}
                aria-expanded={openIndex === index}
                aria-controls={`${item.id}-content`}
                className="w-full px-6 py-5 flex items-center justify-between text-right hover:bg-black/[0.02] transition-colors"
              >
                <span className="font-medium text-black">{item.question}</span>
                <m.span
                  animate={{ rotate: openIndex === index ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 mr-4"
                >
                  <ChevronDown className="w-5 h-5 text-black/60" />
                </m.span>
              </button>

              <AnimatePresence>
                {openIndex === index && (
                  <m.div
                    id={`${item.id}-content`}
                    role="region"
                    aria-labelledby={`${item.id}-trigger`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-5 text-black/60 leading-relaxed border-t border-black/5 pt-4 whitespace-pre-line">
                      {item.answer}
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </m.div>
          ))}
        </div>

      </div>
    </section>
  );
}
