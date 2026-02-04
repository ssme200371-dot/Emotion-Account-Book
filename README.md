# Expense Emotions

A lean, ad-revenue focused PWA for tracking expenses and emotions.

## Features
- **Expense Tracking**: Quick input for amount + 5 emotion categories.
- **PWA Ready**: Installable on mobile devices (Manifest + Service Worker support via next-pwa).
- **Ad-Friendly**: Fixed bottom placeholder for Google AdSense.
- **Monetization**: "Detailed Report" unlock trigger integrating Toss Payments.

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Build for Production**
   ```bash
   npm run build
   npm start
   ```

## Configuration
- **AdSense**: Update `app/layout.tsx` -> `#adsense-banner` with your actual AdSense code.
- **Toss Payments**: Update `components/TossPayment.tsx` with your real `clientKey`.
- **Manifest**: Customize `public/manifest.json` with your own icons and theme colors.
