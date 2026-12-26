# India Post Speed Post Rate (`in-indiapost-size`)

**Live App**: https://peterkuo.github.io/in-indiapost-size/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable India Post domestic tariff & volumetric size estimator (`IN` region only). Calculates **Speed Post** (Oct 1, 2025 revised tariff, Gazette Notification No. 4256) and **Registered Parcel** charges across weight slabs, 6 distance bands, optional add-ons, volumetric weight (`/6000`), size limit checks, and **18% GST**.

> **Disclaimer**: For local estimation reference only — not official postal, tax, or legal advice. Confirm exact pincode-to-pincode tariffs or India Post Parcel (Retail) rates at your local post office or [indiapost.gov.in](https://www.indiapost.gov.in/).

## Features

- **Speed Post (Oct 2025 Revision)**: Exact base rates for `≤ 50 g`, `51–250 g`, `251–500 g`, and `+500 g` steps up to `35 kg` across 6 distance bands (`Local`, `≤ 200 km`, `201–500 km`, `501–1,000 km`, `1,001–2,000 km`, `> 2,000 km`), plus optional **OTP Delivery (+₹5)**, **Registration (+₹5)**, **Student Discount (−10%)**, and **18% GST**.
- **Registered Parcel (Inland)**: Weight-based estimator (`₹19` first 500 g + `₹16` per extra 500 g + `₹17` mandatory registration + `18% GST`) up to `20 kg`.
- **Volumetric Weight & Size Limit Check**: Enter optional box dimensions (`L × B × H cm`) to compute `(L × B × H) / 6000` kg volumetric weight, apply the higher of actual or volumetric weight, check `150 cm` max length and `300 cm` `Length + Girth` limits, and verify document-envelope eligibility (`≤ 500 g`, `≤ 42 × 29.7 × 2.4 cm`).
- **6-Band Distance Comparison**: Compare Base, `18% GST`, and Total Payable across all 6 Speed Post distance bands for the active chargeable weight.
- **100% Local & Offline**: All inputs stay in browser `localStorage` on your device. Zero tracking of inputs, zero runtime CDN dependencies.
- **Languages**: Supports English (`en`) and Hindi (`hi`) UI per `(A)`-class region-specific rules (`IN`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/in-indiapost-size/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
