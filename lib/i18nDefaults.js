// Master list of translatable UI strings. `en` is used as the code-level
// fallback (works even before the DB is seeded); `hi` is pre-filled so the
// site is usable in Hindi out of the box. Admin can add more languages and
// edit any of these from Admin > Languages in the panel.
export const DEFAULT_TRANSLATIONS = [
  // Header / Nav
  { key: "nav.search_placeholder", group: "Header", en: "Search products...", hi: "Products dhundein..." },
  { key: "nav.track_order", group: "Header", en: "Track Order", hi: "Order Track Karein" },
  { key: "nav.account", group: "Header", en: "Account", hi: "Khata" },
  { key: "nav.cart", group: "Header", en: "Cart", hi: "Cart" },
  { key: "nav.request_product", group: "Header", en: "Request a Product", hi: "Product Request Karein" },

  // Home
  { key: "home.shop_now", group: "Home", en: "Shop Now", hi: "Abhi Shopping Karein" },
  { key: "home.shop_by_category", group: "Home", en: "Shop by Category", hi: "Category Se Kharidein" },
  { key: "home.deals_of_day", group: "Home", en: "Deals of the Day", hi: "Aaj Ke Deals" },
  { key: "home.featured_picks", group: "Home", en: "Featured Picks", hi: "Khaas Chuninda" },
  { key: "home.new_arrivals", group: "Home", en: "New Arrivals", hi: "Naye Products" },
  { key: "home.view_all", group: "Home", en: "View all", hi: "Sab Dekhein" },
  { key: "home.hero_title", group: "Home", en: "Every category, one place.", hi: "Har category, ek hi jagah." },
  { key: "home.hero_subtitle", group: "Home", en: "From Home & Kitchen to Fashion, Fitness, Kids and Outdoor — genuine products, at the right price, delivered to your door.", hi: "Home & Kitchen se lekar Fashion, Fitness, Kids aur Outdoor tak — genuine products, sahi keemat par, seedha aapke ghar." },
  { key: "home.no_product_title", group: "Home", en: "Can't find a product?", hi: "Koi product nahi mil raha?" },
  { key: "home.no_product_subtitle", group: "Home", en: "Let us know, we'll try to bring it to the store.", hi: "Batayein hume, hum us product ko store me laane ki koshish karenge." },
  { key: "home.request_new_product", group: "Home", en: "Request a New Product", hi: "Naya Product Request Karein" },

  // Product page
  { key: "product.add_to_cart", group: "Product", en: "Add to Cart", hi: "Cart Me Daalein" },
  { key: "product.buy_now", group: "Product", en: "Buy Now", hi: "Abhi Kharidein" },
  { key: "product.quantity", group: "Product", en: "Quantity", hi: "Quantity" },
  { key: "product.estimated_delivery", group: "Product", en: "Estimated Delivery", hi: "Anumaanit Delivery" },
  { key: "product.combo_offer_title", group: "Product", en: "Combo Offer — Buy More, Save More", hi: "Combo Offer — Zyada Khareedein, Zyada Bachayein" },
  { key: "product.related_products", group: "Product", en: "Related Products", hi: "Milte-Julte Products" },
  { key: "product.reviews_title", group: "Product", en: "Customer Reviews", hi: "Customer Reviews" },
  { key: "product.write_review", group: "Product", en: "Write a Review", hi: "Review Likhein" },
  { key: "product.submit_review", group: "Product", en: "Submit Review", hi: "Review Bhejein" },

  // Cart
  { key: "cart.title", group: "Cart", en: "Your Cart", hi: "Aapka Cart" },
  { key: "cart.empty_title", group: "Cart", en: "Your cart is empty", hi: "Aapka cart khali hai" },
  { key: "cart.order_summary", group: "Cart", en: "Order Summary", hi: "Order Summary" },
  { key: "cart.subtotal", group: "Cart", en: "Subtotal", hi: "Subtotal" },
  { key: "cart.checkout", group: "Cart", en: "Proceed to Checkout", hi: "Checkout Karein" },

  // Checkout
  { key: "checkout.delivery_address", group: "Checkout", en: "Delivery Address", hi: "Delivery Address" },
  { key: "checkout.full_name", group: "Checkout", en: "Full Name", hi: "Poora Naam" },
  { key: "checkout.address1", group: "Checkout", en: "Address Line 1", hi: "Address Line 1" },
  { key: "checkout.address2", group: "Checkout", en: "Address Line 2 (Optional)", hi: "Address Line 2 (Optional)" },
  { key: "checkout.landmark", group: "Checkout", en: "Landmark", hi: "Landmark" },
  { key: "checkout.city", group: "Checkout", en: "City", hi: "Shehar" },
  { key: "checkout.pincode", group: "Checkout", en: "Pincode", hi: "Pincode" },
  { key: "checkout.state", group: "Checkout", en: "State", hi: "Rajya" },
  { key: "checkout.country", group: "Checkout", en: "Country", hi: "Desh" },
  { key: "checkout.phone", group: "Checkout", en: "Phone Number", hi: "Phone Number" },
  { key: "checkout.payment_method", group: "Checkout", en: "Payment Method", hi: "Payment Ka Tarika" },
  { key: "checkout.cod", group: "Checkout", en: "Cash on Delivery", hi: "Cash on Delivery" },
  { key: "checkout.prepaid", group: "Checkout", en: "Prepaid (Online Payment)", hi: "Prepaid (Online Payment)" },
  { key: "checkout.coupon_placeholder", group: "Checkout", en: "Coupon code", hi: "Coupon code" },
  { key: "checkout.apply", group: "Checkout", en: "Apply", hi: "Apply Karein" },
  { key: "checkout.place_order", group: "Checkout", en: "Place Order", hi: "Order Place Karein" },
  { key: "checkout.pay_and_place_order", group: "Checkout", en: "Pay & Place Order", hi: "Payment Karke Order Karein" },
  { key: "checkout.total", group: "Checkout", en: "Total", hi: "Total" },
  { key: "checkout.free", group: "Checkout", en: "FREE", hi: "MUFT" },

  // Footer
  { key: "footer.help", group: "Footer", en: "Help", hi: "Sahayata" },
  { key: "footer.policies", group: "Footer", en: "Policies", hi: "Niyam" },
  { key: "footer.why_shop", group: "Footer", en: "Why Shop With Us", hi: "Hamse Kyun Kharidein" },
  { key: "footer.my_orders", group: "Footer", en: "My Orders", hi: "Mere Orders" },
  { key: "footer.give_feedback", group: "Footer", en: "Give Feedback", hi: "Feedback Dein" },

  // Badges
  { key: "badge.free_shipping", group: "Badges", en: "Free Shipping", hi: "Muft Shipping" },
  { key: "badge.cod", group: "Badges", en: "Cash on Delivery", hi: "Cash on Delivery" },
  { key: "badge.secure_payment", group: "Badges", en: "Secure Payment", hi: "Surakshit Payment" },
  { key: "badge.return_policy", group: "Badges", en: "Day Returns", hi: "Din Ka Return" },
];

export const DEFAULT_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", isDefault: true },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", isDefault: false },
];

export function buildDefaultValuesMap() {
  const map = {};
  for (const t of DEFAULT_TRANSLATIONS) {
    map[t.key] = { en: t.en, hi: t.hi };
  }
  return map;
}
