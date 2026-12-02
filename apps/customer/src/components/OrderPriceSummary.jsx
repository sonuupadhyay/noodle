import React from 'react';
import { calculateOrderPriceSummary } from '../utils/pricing';

/**
 * Standardized 5-Row Order Price Summary Component
 * 1. MRP
 * 2. Discount (in green text)
 * 3. Sub Total
 * 4. Delivery Charges
 * 5. Grand Total Payable (in blue emphasis)
 */
export default function OrderPriceSummary({
  items,
  appliedCoupon,
  pricing: directPricing,
  title = 'ORDER PRICE SUMMARY',
  showItemsCount = false,
  className = '',
  children
}) {
  const summary = directPricing || calculateOrderPriceSummary(items || [], appliedCoupon || null);

  const isDiscountPositive = summary.totalDiscountPaise > 0;

  return (
    <div className={`bg-white p-6 rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] space-y-4 text-xs ${className}`}>
      {/* Title */}
      <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center justify-between">
        <span>{title}</span>
        {showItemsCount && summary.itemCount > 0 && (
          <span className="text-[11px] text-slate-400 font-sans font-normal lowercase">
            ({summary.itemCount} {summary.itemCount === 1 ? 'dish' : 'dishes'})
          </span>
        )}
      </h3>

      {/* 5-Row Price Breakdown */}
      <div className="space-y-3 text-slate-600 font-medium">
        {/* 1. MRP */}
        <div className="flex justify-between items-center">
          <span className="text-slate-700">MRP</span>
          <span className="font-mono font-bold text-slate-900">
            {summary.formatted.mrp}
          </span>
        </div>

        {/* 2. Discount */}
        <div className="flex justify-between items-center text-emerald-600 font-semibold">
          <span className="flex items-center space-x-1.5">
            <span>Discount</span>
            {summary.couponCode && summary.couponDiscountPaise > 0 && (
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 uppercase font-bold">
                {summary.couponCode}
              </span>
            )}
          </span>
          <span className="font-mono font-bold">
            {isDiscountPositive ? summary.formatted.discount : '₹0.00'}
          </span>
        </div>

        {/* 3. Sub Total */}
        <div className="flex justify-between items-center">
          <span className="text-slate-700">Sub Total</span>
          <span className="font-mono font-bold text-slate-900">
            {summary.formatted.subTotal}
          </span>
        </div>

        {/* 4. Delivery Charges */}
        <div className="flex justify-between items-center">
          <span className="text-slate-700">Delivery Charges</span>
          <span className="font-mono font-bold text-slate-900">
            {summary.formatted.deliveryCharges}
          </span>
        </div>

        {/* Optional Platform Fee & Fee GST breakdown */}
        {(summary.platformFeePaise > 0 || summary.waivedReason) && (
          <div className="flex justify-between items-center text-slate-600 text-xs">
            <span className="flex items-center space-x-1.5">
              <span>Platform Fee</span>
              {summary.waivedReason && (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 font-bold">
                  WAIVED
                </span>
              )}
            </span>
            <span className="font-mono font-bold text-slate-900">
              {summary.platformFeePaise > 0 ? summary.formatted.platformFee : '₹0.00'}
            </span>
          </div>
        )}

        {summary.feeGstPaise > 0 && (
          <div className="flex justify-between items-center text-slate-500 text-[11px]">
            <span>GST on Platform Fee</span>
            <span className="font-mono font-semibold text-slate-700">
              {summary.formatted.feeGst}
            </span>
          </div>
        )}

        {summary.otherChargesPaise > (summary.platformFeePaise + summary.feeGstPaise) && (
          <div className="flex justify-between items-center text-slate-500 text-[11px]">
            <span>Taxes & Packaging</span>
            <span className="font-mono">
              ₹{((summary.otherChargesPaise - summary.platformFeePaise - summary.feeGstPaise) / 100).toFixed(2)}
            </span>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-slate-100 pt-3">
          {/* 5. Grand Total Payable */}
          <div className="flex justify-between items-baseline font-bold">
            <span className="text-slate-900 text-sm">Grand Total Payable:</span>
            <span className="font-mono text-lg text-[#1d4ed8]">
              {summary.formatted.grandTotal}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons / Extras */}
      {children}
    </div>
  );
}
