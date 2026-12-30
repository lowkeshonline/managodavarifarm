type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends null
        ? null
        : T extends readonly [infer H, ...infer R]
          ? readonly [Widen<H>, ...Widen<R>]
          : T extends readonly (infer U)[]
            ? Widen<U>[]
            : T extends object
              ? { -readonly [K in keyof T]: Widen<T[K]> }
              : T;

export const en = {
  meta: {
    defaultTitle: "Mana Godavari Farm | Fresh & Healthy Country Eggs",
    titleTemplate: "%s | Mana Godavari Farm",
    description:
      "Order farm-fresh, 100% natural country eggs from Mana Godavari Farm in Andhra Pradesh. Delivered to Rajahmundry, Kakinada and selected areas in Hyderabad. Simple UPI payment and no account needed.",
    applicationName: "Mana Godavari Farm",
    keywords: [
      "Mana Godavari Farm",
      "country eggs",
      "farm fresh eggs",
      "egg delivery Rajahmundry",
      "egg delivery Kakinada",
      "egg delivery Hyderabad",
      "Rajahmundry eggs",
      "natu kodi eggs",
    ],
    ogTitle: "Mana Godavari Farm | Fresh & Healthy Country Eggs",
    ogDescription:
      "Farm-fresh country eggs from our Godavari farm, delivered to Rajahmundry, Kakinada and selected areas in Hyderabad. Order online with UPI.",
    ogLocale: "en_IN",
    siteName: "Mana Godavari Farm",
    home: {
      title: "Fresh & Healthy Country Eggs",
      description:
        "Mana Godavari Farm delivers 100% natural, farm-fresh country eggs to Rajahmundry, Kakinada and selected areas in Hyderabad. Browse packs, order without an account and pay via UPI.",
    },
    eggs: {
      title: "Our Eggs",
      description:
        "Browse farm-fresh country egg packs from Mana Godavari Farm — 6, 12 and 30 egg packs with live availability and simple UPI checkout.",
    },
    cart: {
      title: "Your Cart",
      description: "Review your farm-fresh egg packs before checkout.",
    },
    checkout: {
      title: "Checkout",
      description: "Enter your delivery details and place your farm-fresh egg order.",
    },
    track: {
      title: "Track Your Order",
      description:
        "Check the status of your Mana Godavari Farm order using your Order ID — no account or login needed.",
    },
    support: {
      title: "Contact & Support",
      description:
        "Questions about your egg order, UPI payment or delivery? Contact Mana Godavari Farm by phone, WhatsApp, email, Instagram or the support form.",
    },
    order: {
      title: "Order Details",
      description: "Track your Mana Godavari Farm order and payment status.",
    },
    pay: {
      title: "Pay for Your Order",
      description: "Pay for your Mana Godavari Farm order securely via UPI or PhonePe.",
    },
  },

  common: {
    loading: "Loading page…",
    pausedBanner:
      "We're not accepting new orders right now. Please check back soon or reach out for help.",
    skipToMain: "Skip to main content",
    developerPromo: "Want a website like this for your business? Contact the developer",
    free: "FREE",
    delivery: "Delivery",
    total: "Total",
    optional: "(optional)",
    copy: "Copy",
    copied: "Copied!",
    copyFailed: "Copy failed — select & copy",
    admin: "Admin",
    contactUs: "Contact Us",
    orderNow: "Order Now",
    shopNow: "Shop Now",
    getInTouch: "Get in Touch",
    browseEggs: "Browse Our Eggs",
    packLabel: "{count} pcs",
    packSingular: "pack",
    packPlural: "packs",
    itemSingular: "item",
    itemPlural: "items",
    itemsCount: "Items ({count} {unit})",
    loadingMap: "Loading map…",
    orderKicker: "Order {orderNumber}",
  },

  nav: {
    home: "Home",
    ourEggs: "Our Eggs",
    trackOrder: "Track Order",
    aboutUs: "About Us",
    support: "Support",
    instagram: "Instagram",
    instagramAria: "Mana Godavari Farm on Instagram (opens in a new tab)",
    cart: "Cart",
    cartAriaEmpty: "Cart",
    cartAriaWithCount: "Cart, {count} {unit}",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    primaryAria: "Primary",
    mobileAria: "Mobile",
    logoAria: "Mana Godavari Farm — home",
    logoAlt: "Mana Godavari Farm",
    languageLabel: "Language",
    languageEnglish: "English",
    languageTelugu: "Telugu",
    languageSwitcherAria: "Change language",
  },

  footer: {
    about:
      "A local farm from the Godavari delta, bringing you fresh, natural country eggs with honest care — from our hens to your home.",
    explore: "Explore",
    help: "Help",
    visitAndDelivery: "Visit & Delivery",
    home: "Home",
    ourEggs: "Our Eggs",
    aboutOurFarm: "About Our Farm",
    yourCart: "Your Cart",
    trackYourOrder: "Track Your Order",
    contactAndSupport: "Contact & Support",
    faqs: "Delivery & Payment FAQs",
    reportPaymentIssue: "Report a Payment Issue",
    deliveringTo: "Delivering to:",
    copyright: "© {year} {brandName}. Made with care in Andhra Pradesh.",
  },

  status: {
    order: {
      pending: "Pending",
      confirmed: "Confirmed",
      preparing: "Preparing",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
    },
    payment: {
      pending: "Payment pending",
      awaiting_verification: "Verification pending",
      paid: "Paid",
      failed: "Payment failed",
      refunded: "Refunded",
    },
    support: {
      open: "Open",
      in_progress: "In progress",
      resolved: "Resolved",
    },
  },

  home: {
    hero: {
      eyebrow: "Fresh · Local · Healthy",
      titleLine1: "Fresh & Healthy",
      titleLine2: "Country Eggs",
      subtitle: "From Our Farm to Your Home",
      text: "Naturally raised, collected every morning and delivered fresh to your doorstep — straight from our family farm in the Godavari delta.",
      priceNoteBefore: "Farm packs starting at",
      priceNoteAfter: "· No account needed",
    },
    trust: {
      aria: "Why families trust Mana Godavari Farm",
      items: ["100% Natural", "Farm Fresh", "Fresh Local Delivery", "Healthy Choice"] as const,
    },
    why: {
      kicker: "Rooted in nature",
      title: "Why Choose Mana Godavari Farm?",
      lead: "Simple, honest eggs from hens that live freely and eat well — the way nature intended.",
      cards: [
        {
          title: "Fresh Eggs Daily",
          text: "Collected every morning and packed with care the same day.",
        },
        {
          title: "Healthy Country Chicken",
          text: "Free-roaming hens raised naturally on our Godavari farm.",
        },
        {
          title: "No Chemicals",
          text: "No hormones or chemical additives — just honest, wholesome eggs.",
        },
        {
          title: "Order-First Sourcing",
          text: "We collect all orders first, then source fresh stock from trusted local poultry farms.",
        },
      ] as const,
    },
    products: {
      kicker: "Our farm-fresh picks",
      title: "Choose Your Egg Pack",
      lead: "Freshly packed for your family, with free local delivery.",
      viewAll: "View all eggs",
      emptyTitle: "Fresh stock is on its way",
      emptyText: "Our next batch of eggs is being packed. Please check back shortly.",
      deliveryNote: "Delivering to {areas}",
    },
    steps: {
      kicker: "Simple & secure",
      title: "From Our Farm to Your Doorstep",
      lead: "Ordering fresh eggs takes less than a minute — no login or registration needed.",
      items: [
        {
          title: "Pick your pack",
          text: "Choose from 6, 12 or 30 farm-fresh eggs and add them to your cart.",
        },
        {
          title: "Pin your address",
          text: "Share your name, mobile number and delivery location on the map.",
        },
        {
          title: "Pay via UPI",
          text: "Scan the QR or pay our UPI ID from any UPI app. We verify every payment.",
        },
      ] as const,
    },
    cta: {
      kicker: "Fresh · Natural · Local",
      title: "Order Now & Enjoy the Goodness of Nature",
      text: "Farm-fresh country eggs, packed with care and delivered to your doorstep.",
    },
  },

  story: {
    regionAria: "Our farm story",
    eyebrow: "Our Farm Story",
    slides: [
      {
        title: "It all started in Kakinada.",
        text: "I was born and raised in Kakinada, Andhra Pradesh. Growing up here gave me a deep connection to our people, our food and our roots.",
      },
      {
        title: "From Bengaluru to the Godavari.",
        text: "After completing my B.Tech at Aditya University, Surampalem, I moved to Bengaluru to work in the IT industry. But I always wanted to build something of my own, closer to home.",
      },
      {
        title: "Choosing passion over a corporate career.",
        text: "I left my IT job to start Mana Godavari Farm. My vision was simple: connect with trusted local poultry farms and bring fresh, quality eggs directly to families at honest, affordable prices.",
      },
      {
        title: "Good eggs. Fair prices. Honest relationships.",
        text: "We work with selected farm partners to source fresh, quality eggs at competitive prices. My goal is to make good-quality eggs accessible to every household across our community.",
      },
      {
        title: "Thank you for being part of our journey.",
        text: "— Sriram",
      },
    ] as const,
    slideCounter: "{current} of {total}",
    dotsAria: "Choose a story slide",
    chooseSlideAria: "Show slide {number}: {title}",
    prevSlide: "Previous slide",
    nextSlide: "Next slide",
    playSlideshow: "Play slideshow",
    pauseSlideshow: "Pause slideshow",
    founderAlt: "Sriram, founder of Mana Godavari Farm",
    founderName: "Sriram",
    founderRole: "Founder, Mana Godavari Farm",
  },

  eggs: {
    eyebrow: "Farm Fresh · Pure · Local",
    title: "Our Farm Fresh Eggs",
    leadPure: "Pure",
    leadNutritious: "Nutritious",
    leadLocal: "Local",
    text: "Hand-picked packs of wholesome country eggs, collected every morning and delivered fresh to your doorstep.",
    pausedTitle: "Ordering is paused right now.",
    pausedTextBefore: "You can browse our packs below. Please check back soon or ",
    pausedLink: "contact us",
    pausedTextAfter: " for help.",
    countOne: "{count} pack available",
    countMany: "{count} packs available",
    emptyTitle: "Fresh stock is on its way",
    emptyText:
      "Our next batch of eggs is being packed. Please check back shortly or get in touch with us.",
    assurances: [
      {
        title: "100% Natural",
        text: "Free-roaming country hens, raised without shortcuts.",
      },
      {
        title: "No Chemicals",
        text: "No hormones or chemical additives — ever.",
      },
      {
        title: "Sourced After You Order",
        text: "We collect all orders first, then source fresh stock from trusted local poultry farms and deliver as it arrives.",
      },
    ] as const,
    helpTitle: "Not sure which pack to pick?",
    helpTextBefore: "Call or WhatsApp us at ",
    helpTextAfter:
      ". We're happy to help with family packs, bulk orders and festival deliveries.",
  },

  product: {
    pricePerEgg: "Price per egg",
    inStock: "In stock",
    orderingPaused: "Ordering paused",
    soldOut: "Sold out",
    labelsAria: "Product labels",
    perPack: "per pack",
    soldOutButton: "Sold Out",
    orderingPausedButton: "Ordering Paused",
    addToCart: "Add to Cart",
    addToCartAria: "Add {name} to cart",
    imageAlt: "{name} — {pack} of farm fresh country eggs",
    quantityAria: "{label} quantity",
    removeFromCartAria: "Remove {label} from cart",
    decreaseAria: "Decrease quantity of {label}",
    increaseAria: "Increase quantity of {label}",
  },

  cart: {
    loadingKicker: "Almost there",
    title: "Your Cart",
    lead: "Review your items before checkout.",
    loading: "Loading your cart…",
    emptyKicker: "Your cart",
    emptyTitle: "Your cart is feeling light",
    emptyText:
      "Add a pack of fresh farm eggs and we'll bring them straight to your doorstep.",
    addMore: "+ Add more eggs",
    itemsAria: "Cart items",
    unavailableItem: "Unavailable item",
    imageAlt: "{name} — {pack}",
    itemMeta: "{pack} · {price} per pack",
    noLongerInCatalog: "This item is no longer in our catalog.",
    noLongerAvailable: "No longer available",
    inStock: "In stock",
    removeAria: "Remove {name} from cart",
    unavailableNotice:
      "Some items in your cart are no longer available and won't be included in your order. Remove them or continue with the available items.",
    deliveryTitle: "Fresh local delivery",
    deliveryMeta: "{areas} · {estimate}",
    summaryAria: "Order summary",
    summaryTitle: "Order Summary",
    pausedWarning: "We're not accepting new orders right now. Please check back soon.",
    proceed: "Proceed to Checkout",
    summaryNote: "No account needed. Pay via UPI on the next step.",
    continueShopping: "Continue shopping",
  },

  checkout: {
    gate: {
      hubConfirmed: "Select a valid delivery location to enable checkout.",
      idle: "Select your nearest delivery hub and continue to location.",
      pending: "Confirm this delivery pin to check availability and enable checkout.",
      checking: "Checking delivery availability for this pin…",
      unavailable:
        "Currently outside the selected hub's delivery radius. Move your pin closer, try another hub, or contact us for a bulk order.",
    },
    deliveryStatus: {
      idleTitle: "Check delivery availability",
      idleText:
        "Detect your location, search for your area or tap the map to pin your delivery address.",
      checkingTitle: "Checking delivery availability…",
      checkingMeta: "Driving distance",
      checkingText: "Calculating road distance from this pin to the {hub} delivery hub.",
      checkingButton: "Checking…",
      errorTitle: "Temporary availability error",
      errorMeta: "Not checked",
      errorButton: "Try again",
      pendingTitle: "Confirm this delivery location",
      pendingMeta: "Not checked yet",
      pendingText:
        "Pin updated. Confirm this location to check road distance to the {hub} delivery hub.",
      pendingButton: "Check delivery availability",
      availableTitle: "Delivery Available",
      availableMeta: "{hub} hub",
      availableText:
        "This pin is inside our {hub} delivery radius — {distance} by road from the hub (radius {radius}).",
      unavailableTitle: "Currently Outside Our Delivery Area",
      unavailableMeta: "{hub} hub",
      unavailableTextWithDistance:
        "This pin is {distance} by road from the {hub} hub, which serves a {radius} delivery radius. Move the pin closer or select a different hub.",
      unavailableTextFallback:
        "Move the pin closer to the selected hub or select a different hub.",
      bulkTitle: "Have a bulk order?",
      bulkText: "Contact us for personalized delivery for longer distances.",
      whatsappButton: "Chat on WhatsApp",
      whatsappMessage:
        "Hi Mana Godavari Farm, I have a bulk order enquiry for delivery outside the standard delivery area.",
    },
    loading: {
      kicker: "Secure checkout",
      title: "Checkout",
      lead: "Enter your details to complete the order.",
      loading: "Loading checkout…",
    },
    empty: {
      kicker: "Checkout",
      title: "Your cart is empty",
      text: "Add a pack of fresh farm eggs before heading to checkout.",
    },
    backToCart: "← Back to cart",
    pausedNotice:
      "We're not accepting new orders right now. You can review your details, but please wait until ordering reopens.",
    customer: {
      title: "Customer Details",
      lead: "No account needed — just your name and mobile number.",
      nameLabel: "Full Name",
      namePlaceholder: "Enter your full name",
      mobileLabel: "Mobile Number",
      mobilePlaceholder: "10-digit mobile number",
      mobileAria: "Mobile number (10 digits)",
      mobileHelp: "We'll only call or WhatsApp you about this order.",
      noteLabel: "Delivery Note",
      notePlaceholder: "e.g. Call before delivery, leave at the gate",
    },
    address: {
      title: "Delivery Address",
      lead: "First choose your nearest delivery hub, then pin your exact location so we can check the road distance to that hub.",
      hubLabel: "Select your nearest delivery hub",
      hubStep: "Step 1 of 2",
      hubHelp:
        "Choose the hub closest to your delivery address. We will calculate the road distance from your exact location to this hub.",
      hubPlaceholder: "Select nearest delivery hub",
      hubContinue: "Continue to location",
      hubSelected: "Selected hub:",
      hubChange: "Change hub",
      locationLabel: "Delivery Location",
      locationHint: "{provider} · {hub} hub",
      detectedAddress: "Detected address",
      locationHelp:
        "Drag the pin to fine-tune your exact entrance, or edit the address fields below if needed.",
      houseLabel: "House / Flat / Street / Landmark",
      housePlaceholder: "e.g. 2-14, Temple Street, near RTC Complex",
      houseHelp: "Add your door number and a nearby landmark so we can find your home easily.",
      areaLabel: "Area, Village & Pincode",
      areaPlaceholder: "Auto-filled when you pin your location — edit if needed",
      areaHelp:
        "Auto-filled from the map pin. Please correct the village, district or pincode if needed.",
    },
    validation: {
      hub: "Select your nearest delivery hub and continue to location.",
      locationMissing: "Use your current location or tap the map to drop your delivery pin.",
      locationChecking: "Please wait while we check delivery availability for this pin.",
      locationPending:
        "Confirm this delivery pin to check delivery availability before placing your order.",
      locationUnavailable:
        "Currently Outside Our Delivery Area. Move your pin inside one of our delivery zones, then confirm it again.",
      house: "Enter your house / flat number, street and a landmark.",
      area: "Enter your area, village, district and pincode. Pinning your location will auto-fill this.",
      form: "Please check the highlighted details and try again.",
      placeOrder:
        "We couldn't place your order right now. Please try again in a moment.",
      network: "Network error. Please check your connection and try again.",
    },
    summary: {
      aria: "Order summary",
      title: "Order Summary",
      itemsAria: "Items in this order",
      itemImageAlt: "{name} — {pack}",
      payTitle: "Pay via UPI / PhonePe",
      payText: "You'll get a QR code to scan on the next step.",
      placeOrder: "Place Order & Pay",
      preparingPayment: "Preparing payment…",
      openingPayment: "Opening payment page…",
      pausedWarning: "We're not accepting new orders right now.",
      note: "No card details needed. Every UPI payment is verified by our team before it is marked paid.",
    },
  },

  map: {
    loading: "Loading map…",
    loadingGoogle: "Loading Google Maps…",
    stillLoading: "The map is still loading. Please try again in a moment.",
    searchFailed:
      "Search failed right now. Please try again or tap the map to drop your pin.",
    findingAddress: "Finding the address for this pin…",
    addressFilled: "Address filled below. Add your house number and landmark.",
    addressFailed:
      "Couldn't fetch the address automatically. Please type your area, village and pincode below.",
    dragPin: "Drag to adjust your delivery pin",
    hubTitle: "{hub} delivery hub",
    locationFound:
      "Location found. Check the address below and add your house number.",
    googleFailed:
      "Google Maps couldn't load. Check the API key and internet connection, then reload the page.",
    geoUnsupported:
      "Location detection isn't supported on this browser. Search for your area or tap the map to drop a pin.",
    detectingLocation: "Detecting your current location…",
    permissionBlocked:
      "Location permission was blocked. Allow location access in your browser, or search / tap the map to pin your address.",
    geoTimeout:
      "Location detection timed out. Please try again, or search / tap the map to pin your address.",
    locateFailed:
      "Couldn't detect your location. Please try again, or search / tap the map to pin your address.",
    queryTooShort: "Type a village, area or pincode to search.",
    searchingPlace: "Searching for this place…",
    searchUnavailable:
      "Search is unavailable right now. Please tap the map to drop your pin instead.",
    noResults: "No place found. Try a nearby town or pincode.",
    providerGoogle: "Google Maps",
    providerOsm: "OpenStreetMap",
    osmAttribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    frame: {
      searchLabel: "Search for your delivery address, area, village or pincode",
      searchPlaceholder: "Enter address, area or PIN",
      searchButton: "Search",
      searchingButton: "Searching…",
      suggestionsAria: "Address suggestions",
      searchingPlaces: "Searching places…",
      mapAria:
        "Delivery location map. Tap the map to drop your delivery pin, or use the current location button.",
      locating: "Locating…",
      useMyLocation: "Use my current location",
      tapHint: "Tap the map to drop your delivery pin",
      pinnedAt: "Pinned at {lat}, {lng}",
      noPin: "No pin dropped yet",
    },
  },

  pay: {
    kicker: "Step 2 of 2 · Payment",
    title: "Complete your payment",
    lead: "Order {orderNumber} is reserved. Pay {amount} via UPI and submit your reference to confirm it.",
    viewOrderStatus: "View order status",
    demoTitle: "Demo mode:",
    demoText:
      "online payments aren't live in this preview. Please don't send real money. You can still test the flow by submitting any 8+ character reference number.",
    amountLabel: "Amount to pay",
    freeDelivery: "free delivery",
    includesDelivery: "includes {fee} delivery",
    amountMetaFree: "{count} {unit} · free delivery",
    amountMetaPaid: "{count} {unit} · includes {fee} delivery",
    qrTitle: "Scan the QR to pay",
    qrText:
      "Open PhonePe, Google Pay, Paytm, BHIM or any UPI app, tap Scan and point at the code. On this phone, save the QR below and scan it from your gallery.",
    qrAlt: "UPI QR code to pay {amount} to {payee}",
    saveQr: "Save QR code",
    steps: [
      {
        title: "Scan with any UPI app",
        text: "The exact amount and payee are built into this QR code.",
      },
      {
        title: "Check the details",
        text: "Pay {amount} to {payee}.",
      },
      {
        title: "Submit your UTR below",
        text: "Enter the reference number from your payment app.",
      },
    ] as const,
    upiIdLabel: "UPI ID",
    copyUpiId: "Copy UPI ID",
    utrTitle: "Paid? Submit your UPI reference",
    utrText:
      "We verify every payment by hand before marking it paid, so your order is safe.",
    form: {
      paidDone: "Your payment has been verified. Nothing more to do.",
      refundedDone:
        "This payment has been marked as refunded. Contact us if you have any questions.",
      errMin:
        "Enter the UPI reference / UTR number from your payment app (at least 8 characters).",
      errChars: "Use only letters and numbers from your payment reference.",
      errSaveFallback: "We couldn't save your payment reference. Please try again.",
      errNetwork: "Network error. Please check your connection and try again.",
      failedNotice:
        "We couldn't verify the previous payment. If money was debited from your account, enter the correct UTR below or contact us — we'll sort it out.",
      referenceLabel: "UPI Reference / UTR Number",
      referencePlaceholder: "e.g. 402318765432",
      submitting: "Submitting…",
      updateReference: "Update Reference",
      submitReference: "Submit Reference",
      referenceHelp:
        "You'll find the 12-digit UTR / UPI reference in your payment app's transaction details or SMS. Submitting it does not mark the order paid — our team verifies it first.",
      awaitingStatus:
        "Reference received — verification is pending. You can correct the reference above if you made a typo.",
      paidNoRefBefore: "Paid but the app didn't show a reference? ",
      contactSupportLink: "Contact support with your order details",
      paidNoRefAfter: ".",
    },
    summary: {
      aria: "Order summary",
      title: "Order Summary",
      orderPrefix: "Order",
      itemsAria: "Items in this order",
      payMethodTitle: "Paying via UPI",
      payMethodText: "PhonePe, Google Pay, Paytm, BHIM or any bank UPI app.",
      trackOrder: "Track this order",
      note: "Returning from your UPI app won't mark this order paid. Our team confirms each payment manually.",
    },
  },

  order: {
    kicker: "Order {orderNumber}",
    banners: {
      cancelled: {
        title: "This order was cancelled",
        text: "If you already paid, our team will contact you about a refund. Reach out to support if you have any questions.",
      },
      delivered: {
        title: "Delivered — enjoy your eggs!",
        text: "Your payment is verified and this order has been delivered. Thank you for supporting our family farm.",
      },
      paid: {
        title: "Payment verified — order confirmed!",
        text: "Thank you! We've received your payment and our team is getting your farm-fresh eggs ready.",
      },
      awaitingJustSubmitted: {
        title: "Reference saved — verification in progress",
        text: "Thanks! Our team will check your UPI reference and confirm your order shortly. Keep this page handy — you can also submit a corrected reference below if needed.",
      },
      awaiting: {
        title: "We're verifying your payment",
        text: "Your payment reference is with our team for manual verification. This usually takes a few minutes during delivery hours.",
      },
      refunded: {
        title: "Payment marked as refunded",
        text: "This payment has been refunded. If you have any questions about the refund timing, please contact our support team.",
      },
      failed: {
        title: "We couldn't verify your payment",
        text: "No problem — your order is still reserved. Pay using UPI and submit the correct reference, or contact us if money was debited from your account.",
      },
      pending: {
        title: "Your order is placed — complete payment",
        text: "We've reserved your farm-fresh eggs. Pay via UPI and submit your payment reference so we can confirm and deliver your order.",
      },
    },
    moreEggs: "← Order more eggs",
    orderBadge: "Order: {status}",
    paymentBadge: "Payment: {status}",
    viewPaymentDetails: "View payment details",
    payNow: "Pay Now",
    needHelp: "Need help?",
    referenceSavedStrong: "Reference saved.",
    referenceSavedWithUtr: "We've recorded UTR {utr} and will verify it shortly.",
    referenceSavedGeneric: "We've recorded your payment reference and will verify it shortly.",
    progressTitle: "Order Progress",
    estimatedTitle: "Estimated Delivery",
    estimate: {
      cancelled: "This order was cancelled, so there is no delivery estimate.",
      refunded: "This payment was refunded, so no delivery estimate is available.",
      paidPending: "Your estimated delivery date will be confirmed by our team shortly.",
      unpaid: "Your estimated delivery date will be shown here once your payment is verified.",
    },
    itemsTitle: "Items in this Order",
    itemsAria: "Ordered items",
    itemMeta: "{pack} × {quantity} @ {price}",
    deliveryDetailsTitle: "Delivery Details",
    name: "Name",
    mobile: "Mobile",
    address: "Address",
    hub: "Delivery hub",
    note: "Delivery note",
    pin: "Location pin",
    openMaps: "Open in Google Maps",
    coords: "({lat}, {lng})",
    asideAria: "Payment and order information",
    paymentTitle: "Payment",
    amount: "Amount",
    status: "Status",
    method: "Method",
    utr: "Your UTR",
    verifiedOn: "Verified on",
    placedOn: "Placed on",
    upiMethod: "UPI · {upiId}",
    awaitingNote:
      "We usually verify payments within a few minutes during delivery hours. This page refreshes automatically.",
    helpTitle: "Order {orderNumber}",
    helpText:
      "Use this Order ID to check your status anytime, or keep it handy when calling or messaging us about this order.",
    contactSupport: "Contact support",
    demoNote:
      "Demo preview: orders and payments are stored locally and verified manually from the admin panel.",
    progress: {
      aria: "Order progress",
      cancelledTitle: "Order cancelled",
      cancelledText:
        "This order was cancelled. If you already paid, our team will contact you about a refund.",
      completed: "Completed",
      steps: [
        { label: "Order Placed", hint: "We've received your order" },
        { label: "Confirmed", hint: "Payment verified & order accepted" },
        { label: "Preparing", hint: "Your eggs are being packed" },
        { label: "Out for Delivery", hint: "On the way to your home" },
        { label: "Delivered", hint: "Enjoy your farm-fresh eggs" },
      ] as const,
    },
  },

  track: {
    eyebrow: "No login needed",
    title: "Track Your Order",
    lead: "Check your order status with your Order ID",
    text: "Placed your order without creating an account? Enter the Order ID from your confirmation page to see the latest delivery and payment status.",
    errors: {
      empty: "Enter your Order ID to check the status of your order.",
      rateLimit: "Too many order lookups. Please wait a few minutes and try again.",
      notFound:
        "We couldn't find an order with that ID. Please check the Order ID from your confirmation page and try again.",
    },
    cardTitle: "Check your order status",
    cardLead:
      "Your Order ID looks like {example} and is shown on your payment screen and order confirmation.",
    paymentLine: "Payment · {status}",
    estimatedDelivery: "Estimated delivery · {date}",
    deliveryPending: "Delivery date pending",
    privateLinkHelp:
      "Use your private confirmation link for full details and payment changes.",
    form: {
      label: "Order ID",
      placeholder: "MGF-261223-AB12",
      submit: "Check Status",
      help: "You can enter the Order ID with or without the dashes.",
    },
    orderMore: "Order more eggs",
    helpTitle: "Where do I find my Order ID?",
    helpList: [
      "It is shown on your payment page and order confirmation screen.",
      "It is also used as the note in your UPI payment request.",
      "It looks like MGF-261223-AB12.",
    ] as const,
    helpFootBefore: "Lost your Order ID or need help with a payment? ",
    helpFootLink: "Contact support",
  },

  support: {
    eyebrow: "We're here to help",
    title: "Contact & Support",
    lead: "Questions about an order, payment or delivery?",
    text: "A real person from our farm team will get back to you. For anything urgent, a quick call or WhatsApp is the fastest way to reach us.",
    callTitle: "Call or WhatsApp",
    callText: "Fastest for order updates and payment queries.",
    emailTitle: "Email us",
    emailText: "We usually reply within a day.",
    formKicker: "Send a message",
    formTitle: "How can we help?",
    formLead:
      "Fill in the form and our team will get back to you on your mobile number or by email.",
    orderNoteBefore: "We've added your order ",
    orderNoteAfter: " to the message below — just add your question.",
    defaultMessage: "Hi, I need help with my order {orderNumber}. ",
    defaultSubject: "Payment or UTR issue",
    subjectOptions: [
      { value: "Payment or UTR issue", label: "Payment or UTR issue" },
      { value: "Order or delivery question", label: "Order or delivery question" },
      { value: "Change or cancel my order", label: "Change or cancel my order" },
      { value: "Bulk or festival order", label: "Bulk or festival order" },
      { value: "Product feedback", label: "Product feedback" },
      { value: "Something else", label: "Something else" },
    ] as const,
    faqs: [
      {
        question: "How do I pay for my order?",
        answer:
          "After checkout you'll land on a payment page with a QR code for the exact amount. Open PhonePe, Google Pay, Paytm, BHIM or any UPI app, tap Scan and point at the QR. On the same phone, tap Save QR code and scan it from your gallery, or copy the farm's UPI ID and pay it from inside your UPI app. Once paid, submit the UPI reference (UTR) number from your payment app so our team can verify it.",
      },
      {
        question: "Is my payment marked as paid automatically?",
        answer:
          "No. Returning to this website from PhonePe or any UPI app never marks an order as paid. Every payment is checked by our team against our farm's UPI account, and only then is your order confirmed. You can follow the status on your order page at any time.",
      },
      {
        question: "Do I need to create an account?",
        answer:
          "No account or password is needed. Just enter your name, mobile number and delivery location at checkout. Save your order link to check the status later.",
      },
      {
        question: "Where do you deliver and how long does it take?",
        answer: "We currently deliver to {deliveryAreas}. {deliveryEstimate}.",
      },
      {
        question: "My money was debited but the payment shows pending or failed. What should I do?",
        answer:
          "If a payment fails and money is deducted from your account, don't worry — in most cases, the amount is automatically credited back to your account. If the payment succeeds but your order is rejected, please contact us through the support page, give us a call or message us on WhatsApp. We will refund your money within 24 hours.",
      },
      {
        question: "Can I change or cancel my order after placing it?",
        answer:
          "Yes, as long as your order hasn't been dispatched yet. Call or WhatsApp us as soon as possible with your order number. Once an order is out for delivery, changes may not be possible.",
      },
      {
        question: "Is cash on delivery available?",
        answer:
          "Not at the moment — we accept UPI payments only (PhonePe, Google Pay, Paytm, BHIM or any bank UPI app). This keeps our deliveries contactless and our prices honest.",
      },
      {
        question: "Do you take bulk, festival or regular weekly orders?",
        answer:
          "Absolutely. For family functions, festivals, bakeries or weekly subscriptions, call us at {phone} or send a message using the form with your requirement and delivery date.",
      },
    ] as const,
    faqKicker: "Quick answers",
    faqTitle: "Frequently Asked Questions",
    faqFootBefore: "Can't find what you need? Call us at ",
    faqFootOr: " or ",
    faqFootBrowse: "browse our eggs",
    faqFootAfter: ".",
    faqFollowBefore: " Follow us on ",
    faqFollowAfter: ".",
    form: {
      nameLabel: "Your Name",
      namePlaceholder: "Enter your full name",
      phoneLabel: "Mobile Number",
      phonePlaceholder: "10-digit mobile number",
      phoneAria: "Mobile number (10 digits)",
      subjectLabel: "Subject",
      subjectPlaceholder: "Choose a subject",
      messageLabel: "How can we help?",
      messagePlaceholder:
        "Share your order number, UTR number or question so we can help quickly.",
      charactersCount: "{count}/1000 characters",
      honeypotLabel: "Website",
      sending: "Sending…",
      submit: "Send Message",
      note: "We'll only use your number to respond to this message. For order-specific queries, include your order number. It's on your order confirmation page.",
      errors: {
        name: "Enter your name.",
        phone: "Enter a valid 10-digit Indian mobile number.",
        subject: "Choose a subject.",
        message: "Tell us a little more so we can help (at least 10 characters).",
        form: "Please check the highlighted details and try again.",
        sendFallback: "We couldn't send your message right now. Please try again.",
        network: "Network error. Please check your connection and try again.",
      },
      success: {
        title: "Message sent!",
        text: "Thanks for reaching out, {name}. Our team usually replies within a few hours during delivery hours. For urgent payment or delivery issues, please call us directly.",
        friendFallback: "friend",
        sendAnother: "Send another message",
      },
    },
  },

  notFound: {
    code: "404",
    title: "This page has rolled away.",
    text: "The page you're looking for doesn't exist or may have moved. Let's get you back to the fresh stuff.",
    backHome: "Back to Home",
    browseEggs: "Browse Our Eggs",
  },

  errors: {
    deliveryUnavailable:
      "Delivery availability is temporarily unavailable. Please try again in a moment.",
    orderingPaused: "We are not accepting new orders right now.",
    deliveryHubUnavailable:
      "The selected delivery hub is no longer available. Please choose another delivery hub.",
    orderNumberConflict: "Order number already exists.",
    orderNotFound: "Order not found.",
    orderClosed: "This order is cancelled or its payment has already been reviewed.",
    markPaidFirst: "Mark the order as paid before assigning an estimated delivery date.",
    outsideDeliveryArea:
      "Currently Outside Our Delivery Area. Move your delivery pin inside one of our delivery zones and try again.",
    itemUnavailable:
      "One of the items in your cart is no longer available. Please review your cart and try again.",
    maxPacksPerProduct:
      "You can order up to 20 packs of {product} ({packSize} pcs) at a time. Please reduce the quantity or place a second order.",
    cartEmpty: "Your cart is empty.",
    orderNumberAllocationFailed:
      "Could not allocate a unique order number. Please try again.",
    requestTooLarge: "Request is too large.",
    invalidRequest: "Invalid request.",
    tooManyOrders: "Too many order attempts. Please wait a few minutes and try again.",
    orderPlaceFailed:
      "We couldn't place your order right now. Please try again in a moment.",
    tooManyPaymentAttempts:
      "Too many attempts. Please wait a few minutes and try again.",
    paymentReferenceSaveFailed:
      "We couldn't save your payment reference right now. Please try again.",
    tooManySupportMessages:
      "Too many messages. Please wait a few minutes and try again.",
    supportSendFailed:
      "We couldn't send your message right now. Please try again or call us.",
    deliveryRateMinute: "Too many delivery checks. Please wait a moment and try again.",
    deliveryRateHour: "Too many delivery checks. Please try again later.",
    geoReverseRateLimit: "Too many location lookups. Please wait a moment.",
    invalidCoordinates: "Invalid coordinates.",
    addressLookupUnavailable: "Address lookup is unavailable. Please type your address.",
    geoSearchRateLimit: "Too many searches. Please wait a moment.",
    geoSearchUnavailable: "Location search is unavailable. Pin your location on the map.",
    geoQueryTooShort: "Type a village, area or pincode.",
    validation: {
      mobileRequired: "Enter your mobile number.",
      mobileInvalid: "Enter a valid 10-digit Indian mobile number.",
      emailRequired: "Enter an email address.",
      emailInvalid: "Enter a valid email address.",
      emailTooLong: "Email address is too long.",
      imageRequired: "Enter an image path or URL.",
      imageTooLong: "Image URL is too long.",
      imageInvalid:
        "Use a local path like /images/product-6.jpg or an https:// image URL.",
      upiIdRequired: "Enter the farm's UPI ID.",
      upiIdTooLong: "UPI ID is too long.",
      upiIdInvalid: "Enter a valid UPI ID, for example name@bank.",
      productMissing: "Missing product.",
      quantityWhole: "Quantity must be a whole number.",
      quantityMin: "Quantity must be at least 1.",
      quantityMax: "Maximum 20 packs per item.",
      hubRequired: "Select your nearest delivery hub.",
      orderMissing: "Missing order.",
      estimatedDateRequired: "Choose a valid estimated delivery date.",
      estimatedDatePast: "Estimated delivery date cannot be in the past.",
      nameRequired: "Enter your full name.",
      nameTooLong: "Name is too long.",
      nameChars: "Name can only contain letters, spaces and . ' -",
      addressRequired:
        "Enter your complete delivery address with house number and landmark.",
      addressTooLong: "Address is too long.",
      locationRequired: "Pin your delivery location on the map.",
      locationIndia: "Location must be within India.",
      cartEmpty: "Your cart is empty.",
      tooManyItems: "Too many different items in one order.",
      noteTooLong: "Note is too long.",
      utrRequired: "Enter the UPI reference / UTR number from your payment app.",
      utrTooLong: "Reference number is too long.",
      utrChars: "Use only letters and numbers from your payment reference.",
      contactNameRequired: "Enter your name.",
      subjectRequired: "Choose a subject.",
      subjectTooLong: "Subject is too long.",
      messageMin: "Tell us a little more so we can help (at least 10 characters).",
      messageTooLong: "Message is too long.",
      passwordRequired: "Enter your password.",
      searchQueryRequired: "Type a village, area or pincode.",
      productNameRequired: "Enter a product name.",
      descriptionMin: "Write a short description (at least 10 characters).",
      descriptionTooLong: "Description is too long.",
      packSizeRequired: "Enter the pack size.",
      packSizeWhole: "Pack size must be a whole number.",
      packSizeMin: "Pack size must be at least 1.",
      packSizeMax: "Pack size cannot exceed 200.",
      priceRequired: "Enter a price.",
      priceMin: "Price must be at least ₹1.",
      priceMax: "Price is too high.",
      labelsTooLong: "Labels are too long.",
      labelMax: "Each label must be 30 characters or fewer.",
      labelsMax: "Add at most 8 labels.",
      displayOrderRequired: "Enter a display order.",
      displayOrderWhole: "Display order must be a whole number.",
      displayOrderNegative: "Display order cannot be negative.",
      displayOrderHigh: "Display order is too high.",
      hubRefTooLong: "Hub reference is too long.",
      hubRefInvalid: "Invalid delivery hub reference.",
      hubNameRequired: "Enter a hub name (at least 2 characters).",
      hubNameTooLong: "Hub name is too long.",
      latitudeRequired: "Enter the hub latitude.",
      latitudeInvalid: "Enter a valid hub latitude.",
      latitudeIndia: "Latitude must be between 6 and 38 (India).",
      longitudeRequired: "Enter the hub longitude.",
      longitudeInvalid: "Enter a valid hub longitude.",
      longitudeIndia: "Longitude must be between 68 and 98 (India).",
      radiusRequired: "Enter the delivery radius.",
      radiusInvalid: "Enter a valid delivery radius.",
      radiusMin: "Radius must be at least 1 km.",
      radiusMax: "Radius cannot exceed 100 km.",
      farmNameRequired: "Enter the farm name.",
      taglineRequired: "Enter a short tagline.",
      phoneRequired: "Enter a contact phone number.",
      phoneTooLong: "Phone number is too long.",
      phoneChars: "Use digits, spaces and + ( ) - only.",
      instagramTooLong: "Instagram link is too long.",
      instagramInvalid: "Enter a valid Instagram profile link.",
      farmAddressRequired: "Enter the farm address.",
      deliveryAreasRequired: "Enter the delivery areas.",
      hubsMin: "Configure at least 1 delivery hub.",
      hubsMax: "Configure at most 20 delivery hubs.",
      hubsActiveMin: "Keep at least one delivery hub active.",
      deliveryNoteRequired: "Enter a delivery note.",
      deliveryFeeRequired: "Enter a delivery fee (0 for free).",
      deliveryFeeNegative: "Delivery fee cannot be negative.",
      deliveryFeeMax: "Delivery fee cannot exceed ₹500.",
      payeeNameRequired: "Enter the UPI payee name.",
      announcementTooLong: "Announcement is too long.",
      generic: "Please check the details and try again.",
    },
  },
};

export type Messages = Widen<typeof en>;
