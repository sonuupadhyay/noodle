/**
 * Centralized Pricing Engine for Customer Cart, Checkout & Orders
 * Strict sequence:
 * 1. MRP
 * 2. Discount
 * 3. Sub Total
 * 4. Delivery Charges
 * 5. Grand Total Payable
 */

export function getItemPricing(item) {
  if (!item) return { quantity: 0, unitMrpPaise: 0, unitSellingPaise: 0, unitDeliveryPaise: 0, totalMrpPaise: 0, totalSellingPaise: 0, itemDiscountPaise: 0, totalDeliveryPaise: 0 };

  const qty = Math.max(1, Number(item.quantity) || 1);
  const foodObj = item.foodItem || {};

  // 1. MRP per unit (in paise)
  let unitMrpPaise = 0;
  if (item.mrpPaise !== undefined && Number(item.mrpPaise) > 0) {
    unitMrpPaise = Math.round(Number(item.mrpPaise));
  } else if (foodObj.pricePaise !== undefined && Number(foodObj.pricePaise) > 0) {
    unitMrpPaise = Math.round(Number(foodObj.pricePaise));
  } else if (foodObj.price !== undefined && Number(foodObj.price) > 0) {
    unitMrpPaise = Math.round(Number(foodObj.price) * 100);
  } else if (item.pricePaise !== undefined && Number(item.pricePaise) > 0) {
    unitMrpPaise = Math.round(Number(item.pricePaise));
  } else if (item.price !== undefined && Number(item.price) > 0) {
    unitMrpPaise = Math.round(Number(item.price) * 100);
  }

  // 2. Selling Price per unit (in paise)
  let unitSellingPaise = 0;
  if (foodObj.discountPricePaise !== undefined && Number(foodObj.discountPricePaise) > 0) {
    unitSellingPaise = Math.round(Number(foodObj.discountPricePaise));
  } else if (foodObj.discountPrice !== undefined && Number(foodObj.discountPrice) > 0) {
    unitSellingPaise = Math.round(Number(foodObj.discountPrice) * 100);
  } else if (item.pricePaise !== undefined && Number(item.pricePaise) > 0) {
    unitSellingPaise = Math.round(Number(item.pricePaise));
  } else if (item.price !== undefined && Number(item.price) > 0) {
    unitSellingPaise = Math.round(Number(item.price) * 100);
  } else {
    unitSellingPaise = unitMrpPaise;
  }

  // If MRP was lower than selling price, normalize MRP to selling price
  if (unitMrpPaise < unitSellingPaise) {
    unitMrpPaise = unitSellingPaise;
  }

  // 3. Delivery Charge per unit (in paise)
  let unitDeliveryPaise = 0;
  if (item.deliveryChargePaise !== undefined && Number(item.deliveryChargePaise) >= 0) {
    unitDeliveryPaise = Math.round(Number(item.deliveryChargePaise));
  } else if (foodObj.deliveryChargePaise !== undefined && Number(foodObj.deliveryChargePaise) >= 0) {
    unitDeliveryPaise = Math.round(Number(foodObj.deliveryChargePaise));
  } else if (item.deliveryCharge !== undefined && Number(item.deliveryCharge) >= 0) {
    unitDeliveryPaise = Math.round(Number(item.deliveryCharge) * 100);
  } else if (foodObj.deliveryCharge !== undefined && Number(foodObj.deliveryCharge) >= 0) {
    unitDeliveryPaise = Math.round(Number(foodObj.deliveryCharge) * 100);
  }

  return {
    quantity: qty,
    unitMrpPaise,
    unitSellingPaise,
    unitDeliveryPaise,
    totalMrpPaise: unitMrpPaise * qty,
    totalSellingPaise: unitSellingPaise * qty,
    itemDiscountPaise: Math.max(0, (unitMrpPaise - unitSellingPaise) * qty),
    totalDeliveryPaise: unitDeliveryPaise
  };
}

export function calculateOrderPriceSummary(items = [], appliedCoupon = null, options = {}) {
  const itemList = Array.isArray(items) ? items : [];

  let totalItemCount = 0;
  let mrpPaise = 0;
  let sellingTotalPaise = 0;
  let itemDiscountPaise = 0;
  let maxItemDeliveryPaise = 0;

  for (const item of itemList) {
    const p = getItemPricing(item);
    totalItemCount += p.quantity;
    mrpPaise += p.totalMrpPaise;
    sellingTotalPaise += p.totalSellingPaise;
    itemDiscountPaise += p.itemDiscountPaise;
    if (p.unitDeliveryPaise > maxItemDeliveryPaise) {
      maxItemDeliveryPaise = p.unitDeliveryPaise;
    }
  }

  // Coupon discount
  let couponDiscountPaise = 0;
  let couponCode = null;
  if (appliedCoupon) {
    couponCode = appliedCoupon.code || appliedCoupon.couponCode || null;
    const rawDisc = appliedCoupon.discountPaise !== undefined
      ? appliedCoupon.discountPaise
      : (appliedCoupon.discountAmount ? Math.round(appliedCoupon.discountAmount * 100) : 0);
    couponDiscountPaise = Math.max(0, Math.round(Number(rawDisc) || 0));
    couponDiscountPaise = Math.min(couponDiscountPaise, sellingTotalPaise);
  }

  // 1. MRP: Sum of original item prices multiplied by quantities
  // 2. Discount: Sum of difference between original and discounted prices + coupon discount
  const totalDiscountPaise = itemDiscountPaise + couponDiscountPaise;

  // 3. Sub Total: MRP − Discount
  const subTotalPaise = Math.max(0, mrpPaise - totalDiscountPaise);

  // 4. Delivery Charges: FIXED ONCE PER ORDER (Never multiplied by item count or quantities)
  let deliveryChargesPaise = 0;
  if (itemList.length > 0) {
    if (options.overrideDeliveryFeePaise !== undefined && options.overrideDeliveryFeePaise !== null) {
      deliveryChargesPaise = Math.max(0, Math.round(Number(options.overrideDeliveryFeePaise)));
    } else if (maxItemDeliveryPaise > 0) {
      deliveryChargesPaise = maxItemDeliveryPaise;
    } else {
      deliveryChargesPaise = 2000; // Configured standard delivery fee ₹20
    }
  }

  // Platform Fee & Applicable GST (resolved strictly from backend fee engine)
  const platformFeePaise = Math.max(0, Math.round(Number(options.platformFeePaise || 0)));
  const feeGstPaise = Math.max(0, Math.round(Number(options.feeGstPaise || 0)));
  const waivedReason = options.waivedReason || '';
  const extraChargesPaise = Math.max(0, Math.round(Number(options.extraChargesPaise || 0)));
  const otherChargesPaise = options.otherChargesPaise !== undefined && options.otherChargesPaise !== null
    ? Math.max(0, Math.round(Number(options.otherChargesPaise)))
    : (platformFeePaise + feeGstPaise + extraChargesPaise);

  // 5. Grand Total Payable: Sub Total + Delivery Charges + Platform Fee + GST/other charges
  const grandTotalPayablePaise = Math.max(0, subTotalPaise + deliveryChargesPaise + otherChargesPaise);

  return {
    itemCount: totalItemCount,
    mrpPaise,
    itemDiscountPaise,
    couponDiscountPaise,
    couponCode,
    totalDiscountPaise,
    subTotalPaise,
    deliveryChargesPaise,
    platformFeePaise,
    feeGstPaise,
    waivedReason,
    otherChargesPaise,
    grandTotalPayablePaise,
    formatted: {
      mrp: `₹${(mrpPaise / 100).toFixed(2)}`,
      discount: totalDiscountPaise > 0 ? `-₹${(totalDiscountPaise / 100).toFixed(2)}` : '₹0.00',
      subTotal: `₹${(subTotalPaise / 100).toFixed(2)}`,
      deliveryCharges: `₹${(deliveryChargesPaise / 100).toFixed(2)}`,
      platformFee: `₹${(platformFeePaise / 100).toFixed(2)}`,
      feeGst: `₹${(feeGstPaise / 100).toFixed(2)}`,
      grandTotal: `₹${(grandTotalPayablePaise / 100).toFixed(2)}`
    }
  };
}
