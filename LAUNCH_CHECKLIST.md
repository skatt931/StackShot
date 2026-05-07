# StackShot Launch Checklist

Use this checklist to track everything needed to launch the StackShot website and sell the macOS app.

## Project Info

- Product name: `StackShot`
- Website host: `Cloudflare Pages`
- Payment / checkout provider: `Lemon Squeezy`
- App platform: `macOS`
- Website project directory: `tauri-stackshot`
- Website build command: `npm run build`
- Website output directory: `dist`

## 1. Product Basics

- [ ] Confirm final product name
- [ ] Confirm final one-line product description
- [ ] Confirm final price
- [ ] Confirm whether pricing is one-time purchase or subscription
- [ ] Confirm supported macOS versions
- [ ] Confirm support email address
- [ ] Create a short public support/contact page or section
- [ ] Prepare final app icon
- [ ] Prepare final screenshots for the landing page
- [ ] Prepare social preview image for link sharing

Notes:

```text

```

## 2. Domain And Hosting

- [ ] Choose and buy a domain
- [ ] Create or choose a Cloudflare account
- [ ] Add the domain to Cloudflare
- [ ] Confirm DNS is active in Cloudflare
- [ ] Create a GitHub repository for the project
- [ ] Push the project to GitHub
- [ ] Create a Cloudflare Pages project
- [ ] Connect Cloudflare Pages to the GitHub repository
- [ ] Set Cloudflare Pages root directory to `tauri-stackshot`
- [ ] Set build command to `npm run build`
- [ ] Set output directory to `dist`
- [ ] Deploy first preview build
- [ ] Deploy first production build
- [ ] Connect custom domain to Cloudflare Pages
- [ ] Confirm HTTPS works
- [ ] Confirm the website loads from the final domain
- [ ] Confirm automatic deploys work after pushing to GitHub

Links:

```text
Domain:
Cloudflare Pages project:
Production URL:
GitHub repo:
```

## 3. Website Readiness

- [ ] Replace placeholder buy button with real checkout link
- [ ] Add final product copy to hero section
- [ ] Add final pricing copy
- [ ] Add clear install/download wording
- [ ] Add macOS permission explanation
- [ ] Add FAQ section
- [ ] Add refund policy link
- [ ] Add privacy policy link
- [ ] Add terms link
- [ ] Add support email link
- [ ] Add favicon
- [ ] Add page title
- [ ] Add meta description
- [ ] Add Open Graph title
- [ ] Add Open Graph description
- [ ] Add Open Graph image
- [ ] Test desktop layout
- [ ] Test mobile layout
- [ ] Test all navigation links
- [ ] Test all external links
- [ ] Test checkout button
- [ ] Run production build locally with `npm run build`

Notes:

```text

```

## 4. Payment And Digital Delivery

- [ ] Create Lemon Squeezy account
- [ ] Complete account verification
- [ ] Create store
- [ ] Create product for StackShot
- [ ] Set price
- [ ] Add product description
- [ ] Upload app download file
- [ ] Enable license keys if needed
- [ ] Configure checkout branding
- [ ] Configure receipt email
- [ ] Configure post-purchase instructions
- [ ] Configure refund policy
- [ ] Configure payout method
- [ ] Create checkout link
- [ ] Add checkout link to website
- [ ] Run test purchase if available
- [ ] Confirm buyer receives download link
- [ ] Confirm buyer receives license key if enabled
- [ ] Confirm refund flow is understood

Links:

```text
Lemon Squeezy store:
Product dashboard:
Checkout URL:
Test purchase notes:
```

## 5. Mac App Build

- [ ] Confirm final Tauri app name
- [ ] Confirm final bundle identifier
- [ ] Confirm final app version
- [ ] Confirm final app icon is included
- [ ] Confirm screenshot capture works
- [ ] Confirm global shortcut works
- [ ] Confirm shortcut recording works
- [ ] Confirm copy action works
- [ ] Confirm delete action works
- [ ] Confirm quit action works
- [ ] Confirm app stores captures in the expected app data directory
- [ ] Confirm app handles Screen Recording permission correctly
- [ ] Build production app with `npm run tauri:build`
- [ ] Locate generated `.dmg`
- [ ] Locate generated `.app`
- [ ] Locate generated `.zip` if available
- [ ] Install generated build locally
- [ ] Launch installed build
- [ ] Test installed build after macOS restart

Build notes:

```text
Build date:
Version:
Build artifact path:
Known issues:
```

## 6. Code Signing And Notarization

- [ ] Decide whether to distribute unsigned build for early testing only
- [ ] Join Apple Developer Program if distributing publicly
- [ ] Create Developer ID Application certificate
- [ ] Configure Tauri signing
- [ ] Enable hardened runtime if required
- [ ] Build signed app
- [ ] Submit app for Apple notarization
- [ ] Wait for notarization approval
- [ ] Staple notarization ticket to app or DMG
- [ ] Test notarized build on another Mac
- [ ] Confirm Gatekeeper does not block normal launch
- [ ] Upload notarized build to Lemon Squeezy

Notes:

```text
Apple Developer account:
Certificate name:
Notarization status:
```

## 7. Legal And Trust Pages

- [ ] Create Privacy Policy
- [ ] Create Terms of Service
- [ ] Create Refund Policy
- [ ] Add company/person contact details
- [ ] Add support email
- [ ] Add data collection explanation
- [ ] Confirm whether analytics cookies are used
- [ ] Confirm whether cookie banner is needed
- [ ] Confirm tax handling through Lemon Squeezy
- [ ] Link legal pages from website footer
- [ ] Link refund policy from checkout if possible

Links:

```text
Privacy Policy:
Terms:
Refund Policy:
Support:
```

## 8. Analytics And Monitoring

- [ ] Add Cloudflare Web Analytics or another privacy-friendly analytics tool
- [ ] Confirm analytics script loads in production
- [ ] Confirm page views are tracked
- [ ] Track checkout button clicks if needed
- [ ] Add uptime monitoring if desired
- [ ] Set up email alerts for hosting or domain issues
- [ ] Track conversion rate manually after launch

Notes:

```text

```

## 9. Full Launch QA

- [ ] Open final website on desktop Chrome
- [ ] Open final website on desktop Safari
- [ ] Open final website on mobile Safari
- [ ] Open final website on mobile Chrome
- [ ] Confirm first viewport looks polished
- [ ] Confirm screenshots load quickly
- [ ] Confirm text does not overlap
- [ ] Confirm buy button is visible
- [ ] Confirm buy button opens checkout
- [ ] Complete end-to-end test purchase
- [ ] Download app from purchase email or success page
- [ ] Install downloaded app
- [ ] Launch downloaded app
- [ ] Grant Screen Recording permission
- [ ] Capture screenshot
- [ ] Copy screenshot
- [ ] Delete screenshot
- [ ] Restart Mac and test again
- [ ] Confirm support email works
- [ ] Confirm refund/support process is clear

QA notes:

```text
Tester:
Device:
macOS version:
Browser:
Issues found:
```

## 10. Soft Launch

- [ ] Send the site to 5-10 trusted testers
- [ ] Ask testers to buy or use a test purchase flow
- [ ] Ask testers to install the app
- [ ] Ask testers what confused them
- [ ] Ask testers what almost stopped them from buying
- [ ] Fix critical landing page issues
- [ ] Fix critical install issues
- [ ] Fix critical app issues
- [ ] Update FAQ based on tester questions
- [ ] Upload final corrected build

Feedback:

```text

```

## 11. Public Launch

- [ ] Prepare short launch post
- [ ] Prepare Product Hunt copy if using Product Hunt
- [ ] Prepare Reddit post for relevant communities
- [ ] Prepare X / LinkedIn post
- [ ] Prepare Hacker News "Show HN" post if appropriate
- [ ] Prepare demo GIF or short video
- [ ] Confirm website is live
- [ ] Confirm checkout is live
- [ ] Confirm download is live
- [ ] Confirm support email is monitored
- [ ] Publish first launch post
- [ ] Respond to comments and support messages
- [ ] Track first sales and conversion issues
- [ ] Record bugs reported by real users
- [ ] Plan first patch release

Launch links:

```text
Product Hunt:
Reddit:
Hacker News:
X / LinkedIn:
Other:
```

## 12. Post-Launch Maintenance

- [ ] Create issue list for bugs
- [ ] Create issue list for feature requests
- [ ] Decide update cadence
- [ ] Prepare release notes template
- [ ] Decide how customers will receive updates
- [ ] Keep app build artifacts organized by version
- [ ] Monitor failed payments and support requests
- [ ] Review analytics after 7 days
- [ ] Review analytics after 30 days
- [ ] Decide whether pricing or copy needs changes

Notes:

```text

```

