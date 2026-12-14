"use client";

import { useEffect, useState } from "react";
import DEFAULT_POLICIES from "@/lib/defaultPolicies.json";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import ProductPicker from "@/components/admin/ProductPicker";
import { normalizePaymentOptions } from "@/lib/paymentRules";
import { Plus, Trash2, Upload, ArrowUp, ArrowDown } from "lucide-react";

const POLICY_DEFAULTS = DEFAULT_POLICIES;

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [uploadingSlide, setUploadingSlide] = useState(null);
  const [uploadingCategory, setUploadingCategory] = useState(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/settings").then(async (res) => {
      if (res.status === 401) return router.push("/admin/login");
      const data = await res.json();
      setSettings({
        ...data.settings,
        policies: { ...POLICY_DEFAULTS, ...data.settings.policies },
        heroSlides: data.settings.heroSlides || [],
        homeSections: data.settings.homeSections?.length
          ? data.settings.homeSections
          : [
              { type: "deals", title: "Deals of the Day", enabled: true },
              { type: "featured", title: "Featured Picks", enabled: true },
              { type: "new_arrivals", title: "New Arrivals", enabled: true },
            ],
        categoryImages: data.settings.categoryImages || {},
        paymentOptions: normalizePaymentOptions(data.settings.paymentOptions),
      });
    });
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, [router]);

  if (!settings) return <AdminShell><p>Loading...</p></AdminShell>;

  const set = (path, value) => {
    setSettings((prev) => {
      const clone = structuredClone(prev);
      const keys = path.split(".");
      let obj = clone;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return clone;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.settings) toast.success("Settings save ho gayi!");
    } finally {
      setSaving(false);
    }
  };

  const addSlide = () => {
    set("heroSlides", [
      ...settings.heroSlides,
      { imageUrl: "", title: "", subtitle: "", buttonText: "", buttonLink: "" },
    ]);
  };
  const updateSlide = (i, key, value) => {
    const list = [...settings.heroSlides];
    list[i] = { ...list[i], [key]: value };
    set("heroSlides", list);
  };
  const removeSlide = (i) => set("heroSlides", settings.heroSlides.filter((_, idx) => idx !== i));

  const addSection = () => {
    set("homeSections", [...settings.homeSections, { type: "category", title: "", categoryName: "", enabled: true }]);
  };
  const updateSection = (i, key, value) => {
    const list = [...settings.homeSections];
    list[i] = { ...list[i], [key]: value };
    set("homeSections", list);
  };
  const removeSection = (i) => set("homeSections", settings.homeSections.filter((_, idx) => idx !== i));
  const moveSection = (i, direction) => {
    const list = [...settings.homeSections];
    const target = i + direction;
    if (target < 0 || target >= list.length) return;
    [list[i], list[target]] = [list[target], list[i]];
    set("homeSections", list);
  };

  const uploadSlideImage = async (i, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSlide(i);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else updateSlide(i, "imageUrl", data.url);
    } finally {
      setUploadingSlide(null);
      e.target.value = "";
    }
  };

  const uploadCategoryImage = async (categoryName, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCategory(categoryName);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else set("categoryImages", { ...settings.categoryImages, [categoryName]: data.url });
    } finally {
      setUploadingCategory(null);
      e.target.value = "";
    }
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl">Settings</h1>
        <button onClick={save} disabled={saving} className="bg-[#0F3D3E] text-white px-6 py-2.5 rounded-full font-medium">
          {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>

      <div className="flex flex-col gap-6 max-w-2xl">
        <Section title="Branding">
          <Field label="Site Name" value={settings.siteName} onChange={(v) => set("siteName", v)} />
          <Field label="Tagline" value={settings.tagline} onChange={(v) => set("tagline", v)} />
          <Field label="Logo URL" value={settings.logoUrl} onChange={(v) => set("logoUrl", v)} />
          <Field label="Favicon URL" value={settings.faviconUrl} onChange={(v) => set("faviconUrl", v)} />
          <Field label="Theme Color (hex)" value={settings.themeColor} onChange={(v) => set("themeColor", v)} />
        </Section>

        <Section title="Homepage Hero Slides">
          <p className="text-xs text-gray-500 -mt-1">
            Home page ke top par 4-5 slides ka slider dikhega, ek se dusre me automatically ghoomega.
            Har slide ka background image, text aur button link aap yahan se set kar sakte hain.
          </p>
          {settings.heroSlides.length === 0 && (
            <p className="text-xs text-gray-400">Koi slide nahi hai — &ldquo;Add Slide&rdquo; dabakar shuru karein.</p>
          )}
          {settings.heroSlides.map((slide, i) => (
            <div key={i} className="border border-[#DDE2D8] rounded-lg p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">Slide {i + 1}</span>
                <button type="button" onClick={() => removeSlide(i)}>
                  <Trash2 size={14} className="text-[#E8583F]" />
                </button>
              </div>
              {slide.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={slide.imageUrl} alt="" className="w-full h-24 object-cover rounded-lg" />
              )}
              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Background image URL"
                  value={slide.imageUrl}
                  onChange={(e) => updateSlide(i, "imageUrl", e.target.value)}
                  className="flex-1 min-w-[160px] border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
                />
                <label className="flex items-center gap-1 border border-[#DDE2D8] bg-white px-3 py-1.5 rounded-lg text-xs cursor-pointer">
                  <Upload size={12} /> {uploadingSlide === i ? "..." : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadSlideImage(i, e)} />
                </label>
              </div>
              <input
                placeholder="Title"
                value={slide.title}
                onChange={(e) => updateSlide(i, "title", e.target.value)}
                className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
              />
              <input
                placeholder="Subtitle"
                value={slide.subtitle}
                onChange={(e) => updateSlide(i, "subtitle", e.target.value)}
                className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="Button text (e.g. Shop Now)"
                  value={slide.buttonText}
                  onChange={(e) => updateSlide(i, "buttonText", e.target.value)}
                  className="flex-1 border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
                />
                <input
                  placeholder="Button link (e.g. /category/Fashion)"
                  value={slide.buttonLink}
                  onChange={(e) => updateSlide(i, "buttonLink", e.target.value)}
                  className="flex-1 border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addSlide}
            className="flex items-center justify-center gap-1 text-sm bg-[#F2A93B] text-[#0A2B2C] px-3 py-2 rounded-lg font-medium"
          >
            <Plus size={14} /> Add Slide
          </button>
        </Section>

        <Section title="Homepage Sections (below the hero)">
          <p className="text-xs text-gray-500 -mt-1">
            Hero ke niche home page par kaun se product-rows dikhengi, kis order me, aur kya naam
            se — sab yahan se control karein. Har row horizontally scroll hoti hai (log right
            scroll karke aur products dekh sakte hain). Chahe on/off karein ya naya category-based
            row add karein.
          </p>
          {settings.homeSections.map((section, i) => (
            <div key={i} className="border border-[#DDE2D8] rounded-lg p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">Row {i + 1}</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => moveSection(i, -1)} disabled={i === 0} className="disabled:opacity-30">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" onClick={() => moveSection(i, 1)} disabled={i === settings.homeSections.length - 1} className="disabled:opacity-30">
                    <ArrowDown size={14} />
                  </button>
                  <button type="button" onClick={() => removeSection(i)}>
                    <Trash2 size={14} className="text-[#E8583F]" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <select
                  value={section.type}
                  onChange={(e) => updateSection(i, "type", e.target.value)}
                  className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
                >
                  <option value="deals">Deals of the Day (countdown products)</option>
                  <option value="featured">Featured Picks</option>
                  <option value="new_arrivals">New Arrivals (latest)</option>
                  <option value="category">Specific Category / Tag</option>
                </select>
                <label className="flex items-center gap-1 text-xs">
                  <input type="checkbox" checked={section.enabled} onChange={(e) => updateSection(i, "enabled", e.target.checked)} />
                  Visible on site
                </label>
              </div>
              {section.type === "category" && (
                <input
                  placeholder="Category or tag name (e.g. Fashion, Kids)"
                  value={section.categoryName}
                  onChange={(e) => updateSection(i, "categoryName", e.target.value)}
                  className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
                  list="category-suggestions"
                />
              )}
              <input
                placeholder="Custom title (optional)"
                value={section.title}
                onChange={(e) => updateSection(i, "title", e.target.value)}
                className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm"
              />
            </div>
          ))}
          <datalist id="category-suggestions">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
          <button
            type="button"
            onClick={addSection}
            className="flex items-center justify-center gap-1 text-sm bg-[#F2A93B] text-[#0A2B2C] px-3 py-2 rounded-lg font-medium"
          >
            <Plus size={14} /> Add Row
          </button>
        </Section>

        <Section title="Category Images">
          <p className="text-xs text-gray-500 -mt-1">
            &ldquo;Shop by Category&rdquo; section me har category ke liye ek photo lagayein — image na ho to
            default icon dikhega.
          </p>
          {categories.length === 0 && <p className="text-xs text-gray-400">Abhi koi category nahi hai — pehle products add karein.</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {categories.map((cat) => (
              <div key={cat} className="border border-[#DDE2D8] rounded-lg p-2 flex flex-col items-center gap-2">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-[#F5F6F1] flex items-center justify-center">
                  {settings.categoryImages?.[cat] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={settings.categoryImages[cat]} alt={cat} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl">🛍️</span>
                  )}
                </div>
                <span className="text-xs text-center">{cat}</span>
                <label className="flex items-center gap-1 border border-[#DDE2D8] bg-white px-2 py-1 rounded-lg text-xs cursor-pointer">
                  <Upload size={11} /> {uploadingCategory === cat ? "..." : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadCategoryImage(cat, e)} />
                </label>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Social Media Links">
          {["facebook", "instagram", "whatsapp", "youtube", "twitter"].map((k) => (
            <Field key={k} label={k[0].toUpperCase() + k.slice(1)} value={settings.socialLinks?.[k]} onChange={(v) => set(`socialLinks.${k}`, v)} />
          ))}
          <Field
            label="WhatsApp Number for floating chat button (with country code, digits only)"
            value={settings.whatsappNumber}
            onChange={(v) => set("whatsappNumber", v)}
          />
        </Section>

        <Section title="Store Behaviour">
          <Toggle label="Show 'Can't find a product?' banner on homepage" checked={settings.showRequestProductCta} onChange={(v) => set("showRequestProductCta", v)} />
          <Toggle label="Show product reviews" checked={settings.showReviews} onChange={(v) => set("showReviews", v)} />
          <Toggle label="Show star ratings by default" checked={settings.showRatingsDefault} onChange={(v) => set("showRatingsDefault", v)} />
          <Toggle label='Show the rating number (e.g. "4.5") next to the stars' checked={settings.showRatingNumber} onChange={(v) => set("showRatingNumber", v)} />
          <Toggle label="Show coupon code field at checkout" checked={settings.showCouponField} onChange={(v) => set("showCouponField", v)} />
          <Toggle label="Show estimated delivery date" checked={settings.showEstimatedDelivery} onChange={(v) => set("showEstimatedDelivery", v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min delivery days" type="number" value={settings.estimatedDeliveryDaysMin} onChange={(v) => set("estimatedDeliveryDaysMin", +v)} />
            <Field label="Max delivery days" type="number" value={settings.estimatedDeliveryDaysMax} onChange={(v) => set("estimatedDeliveryDaysMax", +v)} />
          </div>
        </Section>

        <Section title="Shipping & Payment">
          <Toggle label="Free shipping site-wide" checked={settings.freeShipping} onChange={(v) => set("freeShipping", v)} />
          {!settings.freeShipping && (
            <Field label="Shipping Fee (₹)" type="number" value={settings.shippingFee} onChange={(v) => set("shippingFee", +v)} />
          )}
        </Section>

        <Section title="Payment Methods (COD / Prepaid / Partial Paid)">
          <p className="text-xs text-gray-500">
            Har method ke liye: <b>ON</b> = sab products par chalu. <b>OFF</b> = kisi bhi product par nahi,
            sirf wahi products jo aap neeche khud add karoge. Checkout par customer ko tabhi koi method dikhega jab cart ke
            <b> saare</b> products us method ko allow karte hon.
          </p>

          {/* ---------- COD ---------- */}
          <div className="border border-[#DDE2D8] rounded-lg p-4 flex flex-col gap-3">
            <Toggle label="Cash on Delivery (COD) — sab products par chalu" checked={settings.paymentOptions.cod.enabled} onChange={(v) => set("paymentOptions.cod.enabled", v)} />
            {!settings.paymentOptions.cod.enabled && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Sirf in products par COD chalu rahega:</p>
                <ProductPicker selectedIds={settings.paymentOptions.cod.allowedProductIds} onChange={(ids) => set("paymentOptions.cod.allowedProductIds", ids)} />
              </div>
            )}
          </div>

          {/* ---------- Prepaid ---------- */}
          <div className="border border-[#DDE2D8] rounded-lg p-4 flex flex-col gap-3">
            <Toggle label="Prepaid (Online Payment) — sab products par chalu" checked={settings.paymentOptions.prepaid.enabled} onChange={(v) => set("paymentOptions.prepaid.enabled", v)} />
            <Field label="Prepaid Discount (₹ off vs COD)" type="number" value={settings.prepaidDiscountAmount} onChange={(v) => set("prepaidDiscountAmount", +v)} />
            <p className="text-xs text-gray-400 -mt-2">Kisi product par ye discount nahi dena ho to us product me &quot;Eligible for prepaid discount&quot; untick karo.</p>
            {!settings.paymentOptions.prepaid.enabled && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Sirf in products par Prepaid chalu rahega:</p>
                <ProductPicker selectedIds={settings.paymentOptions.prepaid.allowedProductIds} onChange={(ids) => set("paymentOptions.prepaid.allowedProductIds", ids)} />
              </div>
            )}
          </div>

          {/* ---------- Partial ---------- */}
          <div className="border border-[#DDE2D8] rounded-lg p-4 flex flex-col gap-3">
            <Toggle label="Partial Paid (Advance online + baaki COD) — sab products par chalu" checked={settings.paymentOptions.partial.enabled} onChange={(v) => set("paymentOptions.partial.enabled", v)} />
            <Field label="Partial Paid Discount (₹ off)" type="number" value={settings.paymentOptions.partial.discountAmount} onChange={(v) => set("paymentOptions.partial.discountAmount", +v)} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-600">Advance kaise lena hai?</label>
                <select
                  value={settings.paymentOptions.partial.advanceType}
                  onChange={(e) => set("paymentOptions.partial.advanceType", e.target.value)}
                  className="w-full border border-[#DDE2D8] rounded-lg px-3 py-2 mt-1"
                >
                  <option value="percent">Percentage (%) of total</option>
                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </div>
              <Field
                label={settings.paymentOptions.partial.advanceType === "percent" ? "Advance (%)" : "Advance (₹)"}
                type="number"
                value={settings.paymentOptions.partial.advanceValue}
                onChange={(v) => set("paymentOptions.partial.advanceValue", +v)}
              />
            </div>
            <p className="text-xs text-gray-400">
              Example: 30% advance, total ₹500 ⇒ customer abhi ₹150 online dega, baaki ₹350 delivery par cash. Kisi product par
              partial nahi dena ho to us product me &quot;Eligible for partial payment&quot; untick karo. Digital products par partial hamesha band rehta hai.
            </p>
            {!settings.paymentOptions.partial.enabled && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Sirf in products par Partial Paid chalu rahega:</p>
                <ProductPicker selectedIds={settings.paymentOptions.partial.allowedProductIds} onChange={(ids) => set("paymentOptions.partial.allowedProductIds", ids)} />
              </div>
            )}
          </div>
        </Section>

        <Section title="Trust Badges">
          <Toggle label="Free Shipping badge" checked={settings.badges?.freeShipping} onChange={(v) => set("badges.freeShipping", v)} />
          <Toggle label="Cash on Delivery badge" checked={settings.badges?.cod} onChange={(v) => set("badges.cod", v)} />
          <Toggle label="Secure Payment badge" checked={settings.badges?.securePayment} onChange={(v) => set("badges.securePayment", v)} />
          <Toggle label="Return Policy badge" checked={settings.badges?.returnPolicy} onChange={(v) => set("badges.returnPolicy", v)} />
          <Field label="Return window (days)" type="number" value={settings.badges?.returnDays} onChange={(v) => set("badges.returnDays", +v)} />
        </Section>

        <Section title="Announcement Bar">
          <Toggle label="Show announcement bar" checked={settings.announcementBar?.enabled} onChange={(v) => set("announcementBar.enabled", v)} />
          <Field label="Message" value={settings.announcementBar?.text} onChange={(v) => set("announcementBar.text", v)} />
        </Section>

        <Section title="Policies">
          {["wholesale", "shipping", "refund", "privacy", "terms", "contact"].map((k) => (
            <div key={k}>
              <label className="text-sm text-gray-600 capitalize">{k} Policy</label>
              <textarea
                value={settings.policies?.[k]}
                onChange={(e) => set(`policies.${k}`, e.target.value)}
                className="w-full border border-[#DDE2D8] rounded-lg px-3 py-2 min-h-[220px] mt-1"
              />
            </div>
          ))}
        </Section>

        <Section title="Email Notifications">
          <Field label="Order alerts bhejein is email par (aapka email)" value={settings.notificationEmail} onChange={(v) => set("notificationEmail", v)} />
          <p className="text-xs text-gray-500">
            SMTP (email bhejne wali service) `.env.local` file me set hoti hai — README.md me steps hain.
            Customer ko email tab jayega jab wo checkout par apna email daalega (optional field hai).
          </p>
        </Section>

        <Section title="Google AdSense (optional)">
          <Field label="AdSense Client ID (e.g. ca-pub-xxxxxxx)" value={settings.adsenseClientId} onChange={(v) => set("adsenseClientId", v)} />
        </Section>

        <button onClick={save} disabled={saving} className="bg-[#0F3D3E] text-white py-3 rounded-full font-medium">
          {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>
    </AdminShell>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <div>
      <label className="text-sm text-gray-600">{label}</label>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-[#DDE2D8] rounded-lg px-3 py-2 mt-1"
      />
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
