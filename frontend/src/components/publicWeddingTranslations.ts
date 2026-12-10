import type { CeremonyKey } from "./publicWeddingMedia";

export type PublicLanguage = "en" | "mr";

export interface StoryItem {
  date: string;
  heading: string;
  description: string;
}

export interface EventItem {
  ceremonyKey: CeremonyKey;
  pill: string;
  date: string;
  title: string;
  time: string;
  location: string;
  attire: string;
}

export interface PhotoTextEntry {
  title: string;
  subtitle: string;
  alt: string;
}

export interface CeremonySectionTranslation {
  badge: string;
  title: string;
  dateTime: string;
  venue: string;
  description: string;
  attire: string;
  photos: Record<string, PhotoTextEntry>;
}

export interface PublicWeddingTranslations {
  defaultBride: string;
  defaultGroom: string;
  nav: {
    brandSubtitle: string;
    ourStory: string;
    gallery: string;
    ceremonies: string;
    film: string;
    schedule: string;
    venue: string;
    rsvp: string;
    rsvpCta: string;
    dashboard: string;
    dashboardTitle: string;
    signIn: string;
    signInTitle: string;
    mobileToggleLabel: string;
    languageGroupLabel: string;
    mobileRsvpConfirm: string;
    mobileRsvpNow: string;
    mobileOpenDashboard: string;
    mobileOrganizerSignIn: string;
  };
  heroVideo: {
    muteLabel: string;
    unmuteLabel: string;
    customizeToggle: string;
    urlPlaceholder: string;
    applyUrlCta: string;
    uploadLabel: string;
    resetCta: string;
    fallbackBadge: string;
  };
  cardDeck: {
    tag: string;
    title: string;
    subtitle: string;
    prevCta: string;
    nextCta: string;
    pauseAutoCta: string;
    playAutoCta: string;
    cardLabel: string;
    cards: {
      oneTag: string;
      oneHeading: string;
      oneSubheading: string;
      oneVerse: string;
      twoTag: string;
      twoHeading: string;
      twoSubheading: string;
      twoVerse: string;
      threeTag: string;
      threeHeading: string;
      threeSubheading: string;
      threeVerse: string;
      fourTag: string;
      fourHeading: string;
      fourSubheading: string;
      fourVerse: string;
      fourCeremonies: [string, string, string];
    };
  };
  hero: {
    pill: string;
    inviteLead: string;
    venueLocation: string;
    countdownTitle: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    ctaRsvp: string;
    ctaItinerary: string;
    ctaFilm: string;
    coupleImageAlt: string;
    loadingDetails: string;
    notFoundNotice: string;
  };
  quote: {
    text: string;
    sub: string;
  };
  story: {
    tag: string;
    title: string;
    showcaseBadge: string;
    showcaseVerse: string;
    showcaseCta: string;
    items: [StoryItem, StoryItem, StoryItem];
  };
  gallery: {
    tag: string;
    title: string;
    subtitle: string;
    viewPhoto: string;
    items: Record<string, PhotoTextEntry>;
  };
  ceremonies: {
    tag: string;
    title: string;
    subtitle: string;
    viewMoments: string;
    attireLabel: string;
    sections: Record<CeremonyKey, CeremonySectionTranslation>;
  };
  film: {
    tag: string;
    title: string;
    subtitle: string;
    badge: string;
    filmTitle: string;
    filmCaption: string;
    playCta: string;
    pauseCta: string;
    muteCta: string;
    unmuteCta: string;
    replayCta: string;
    fullscreenCta: string;
    durationLabel: string;
    unsupportedText: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
  };
  itinerary: {
    tag: string;
    title: string;
    attireLabel: string;
    viewGalleryCta: string;
    eventTypeLabels: Record<string, string>;
    items: [EventItem, EventItem, EventItem, EventItem];
  };
  venue: {
    tag: string;
    title: string;
    badge: string;
    name: string;
    location: string;
    description: string;
    highlights: [string, string, string];
    mapsCta: string;
    imageAlt: string;
  };
  rsvp: {
    tag: string;
    title: string;
    subtitle: string;
    successTitle: string;
    successDesc: string;
    offlineSuccessTitle: string;
    offlineSuccessDesc: string;
    submitAnother: string;
    submittingButton: string;
    errorFallback: string;
    attendingQuestion: string;
    acceptOption: string;
    declineOption: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    guestCountLabel: string;
    guestCountOptions: {
      one: string;
      two: string;
      three: string;
      fourPlus: string;
    };
    dietaryLabel: string;
    dietaryOptions: {
      vegetarian: string;
      jain: string;
      nonVegetarian: string;
      vegan: string;
    };
    wishesLabel: string;
    wishesPlaceholder: string;
    submitButton: string;
  };
  lightbox: {
    closeLabel: string;
    prevLabel: string;
    nextLabel: string;
    dialogLabel: string;
  };
  footer: {
    meta: string;
    ourStory: string;
    gallery: string;
    ceremonies: string;
    film: string;
    events: string;
    palace: string;
    rsvp: string;
    coordinatorDashboard: string;
    agencySignIn: string;
    copyright: string;
  };
}

export const PUBLIC_WEDDING_TRANSLATIONS: Record<PublicLanguage, PublicWeddingTranslations> = {
  en: {
    defaultBride: "Devika Ranawat",
    defaultGroom: "Rohan Singhania",
    nav: {
      brandSubtitle: "AURA • Royal Celebration",
      ourStory: "Our Story",
      gallery: "Pre-Wedding",
      ceremonies: "Ceremonies",
      film: "Wedding Film",
      schedule: "Schedule",
      venue: "Venue",
      rsvp: "RSVP",
      rsvpCta: "RSVP",
      dashboard: "Dashboard",
      dashboardTitle: "Go to Organizer Dashboard",
      signIn: "Sign In",
      signInTitle: "Organizer & Planner Login",
      mobileToggleLabel: "Toggle navigation menu",
      languageGroupLabel: "Language selection",
      mobileRsvpConfirm: "RSVP Confirmation",
      mobileRsvpNow: "RSVP Now",
      mobileOpenDashboard: "Open Dashboard",
      mobileOrganizerSignIn: "Organizer Sign In",
    },
    heroVideo: {
      muteLabel: "Mute backdrop video",
      unmuteLabel: "Unmute backdrop video",
      customizeToggle: "Backdrop Video",
      urlPlaceholder: "Paste custom .mp4 video URL...",
      applyUrlCta: "Apply",
      uploadLabel: "Upload Local Video",
      resetCta: "Reset",
      fallbackBadge: "Photo Backdrop",
    },
    cardDeck: {
      tag: "Royal Invitation Deck",
      title: "Sacred Moments, Card by Card",
      subtitle:
        "Flip through our digital Lagnapatrika one card at a time — blessings, invitation verses, love story poetry, and auspicious ceremonies.",
      prevCta: "Previous",
      nextCta: "Next",
      pauseAutoCta: "Pause Auto",
      playAutoCta: "Auto Play",
      cardLabel: "Card",
      cards: {
        oneTag: "01 • Auspicious Beginning",
        oneHeading: "॥ Shree Ganeshaya Namah ॥",
        oneSubheading: "Vakratunda Mahakaya Suryakoti Samaprabha",
        oneVerse:
          "With the sacred blessings of Lord Ganesha and the joy of both families, we warmly welcome you to our wedding celebration.",
        twoTag: "02 • Cordial Invitation",
        twoHeading: "A Heartfelt Invitation",
        twoSubheading: "Your Presence Is Our Greatest Blessing",
        twoVerse:
          "Join us in celebrating two souls beginning a lifelong journey together. Your love and blessings will illuminate every moment.",
        threeTag: "03 • Our Love Story",
        threeHeading: "Two Hearts, One Eternal Song",
        threeSubheading: "Forever Bound in Grace & Laughter",
        threeVerse:
          "“What began as a gentle glance turned into an unspoken promise — hand in hand, we walk toward a lifetime of shared dreams.”",
        fourTag: "04 • Celebrations & Blessings",
        fourHeading: "Haldi, Shubhvivah & Reception",
        fourSubheading: "Sacred Rituals & Warm Hospitality",
        fourVerse:
          "From sunlit turmeric blessings and sacred wedding mantras to warm Reception wishes, every ritual glows brighter with you beside us.",
        fourCeremonies: ["Haldi Ceremony", "Shubhvivah • Sacred Vows", "Reception & Blessings"],
      },
    },
    hero: {
      pill: "✨ The Royal Union • Auspicious Celebration ✨",
      inviteLead:
        "Together with their families, cordially invite you to share in the joy and blessings of their wedding celebration",
      venueLocation: "The Royal Lake Palace & Fort, Udaipur",
      countdownTitle: "Counting Down to the Sacred Union",
      days: "Days",
      hours: "Hours",
      minutes: "Minutes",
      seconds: "Seconds",
      ctaRsvp: "RSVP to Celebrate",
      ctaItinerary: "View Itinerary",
      ctaFilm: "Watch Wedding Film",
      coupleImageAlt: "Bride and groom standing beneath floral palace arches in Udaipur at twilight",
      loadingDetails: "Loading royal wedding details...",
      notFoundNotice: "Showing AURA royal showcase (requested wedding link was not found).",
    },
    quote: {
      text: "“Two lives, two souls, one eternal journey bounded by honor, laughter, and timeless grace.”",
      sub: "— Devika & Rohan • A Royal Covenant",
    },
    story: {
      tag: "Chapter by Chapter",
      title: "Our Sacred Journey",
      showcaseBadge: "Two Souls • One Eternal Promise",
      showcaseVerse:
        "“Hand in hand beneath golden skies, every heartbeat becomes a promise kept forever.”",
      showcaseCta: "View Portrait",
      items: [
        {
          date: "November 2021 • Mumbai",
          heading: "The Serendipitous Encounter",
          description:
            "Introduced over an evening tea beneath the banyan canopy at the Taj Mahal Palace, what started as a polite family introduction blossomed into five hours of unbroken conversation on literature, travels, and shared aspirations.",
        },
        {
          date: "April 2024 • Lake Como",
          heading: "The Starlit Proposal",
          description:
            "Against the quiet waters of Villa del Balbianello at dusk, Rohan asked Devika for a lifetime together. Surrounded by ancient cypress trees and violin melodies, she whispered yes before the bells chimed across the lake.",
        },
        {
          date: "December 2026 • Udaipur",
          heading: "The Eternal Seven Vows",
          description:
            "Gathered with our most cherished kin and lifelong companions at the Lake Palace, we step forward around the holy fire to consecrate our bond, blending royal traditions with endless devotion.",
        },
      ],
    },
    gallery: {
      tag: "Pre-Wedding Chronicles",
      title: "Timeless Portraits in Udaipur",
      subtitle:
        "Sun-kissed lake crossings, carved marble colonnades, and quiet twilight promises captured before the festivities begin.",
      viewPhoto: "View Photo",
      items: {
        "prewedding-boat": {
          title: "Golden Hour on Lake Pichola",
          subtitle: "Royal Wooden Shikara • Sunset Crossing",
          alt: "Couple seated together on an ornate wooden boat on Lake Pichola at golden hour",
        },
        "prewedding-arches": {
          title: "Walk Through Heritage Arches",
          subtitle: "Sandstone Colonnade • City Palace",
          alt: "Indian couple walking hand in hand beneath carved Rajasthani palace colonnade arches",
        },
        "prewedding-mogra": {
          title: "Beneath Jasmine & Lantern Glow",
          subtitle: "Mogra Terrace • Twilight Laughter",
          alt: "Couple laughing beneath white jasmine garlands and warm fairy lights at dusk",
        },
        "prewedding-jharokha": {
          title: "Whispers at the Jharokha Balcony",
          subtitle: "Jagmandir Overlook • Blue Hour",
          alt: "Couple standing inside a carved stone jharokha overlooking shimmering lake waters at dusk",
        },
      },
    },
    ceremonies: {
      tag: "The Four Sacred Celebrations",
      title: "Ceremony Chronicles",
      subtitle:
        "From sunlit turmeric blessings and intricate henna artistry to a starlit Sangeet and the sacred seven vows.",
      viewMoments: "Expand Portrait",
      attireLabel: "Dress Code:",
      sections: {
        haldi: {
          badge: "Ceremony 01 • Morning Ritual",
          title: "Haldi — Sunlit Marigold Blessings",
          dateTime: "Dec 17 • 10:30 AM",
          venue: "Surya Marble Courtyard",
          description:
            "A radiant morning drenched in fresh turmeric, sandalwood paste, cascading marigold garlands, and joyful laughter as families shower auspicious blessings upon the couple.",
          attire: "Sunlit Yellow, Ivory Chikankari & Floral Accents",
          photos: {
            "haldi-urlis": {
              title: "Laughter in Brass Urlis",
              subtitle: "Marigold & Turmeric Shower • Surya Courtyard",
              alt: "Bride and groom laughing inside hammered brass urlis surrounded by flying marigold petals",
            },
            "haldi-thali": {
              title: "The Sacred Haldi Thali",
              subtitle: "Sandalwood, Turmeric & Rose Petals",
              alt: "Traditional hammered brass thali prepared with turmeric paste, rose petals, and marigold blossoms",
            },
          },
        },
        mehendi: {
          badge: "Ceremony 02 • Afternoon Soirée",
          title: "Mehendi — Lotus Courtyard Henna",
          dateTime: "Dec 17 • 04:00 PM",
          venue: "Zenana Lotus Garden",
          description:
            "Amidst floating lotus blooms, folk melodies, and fragrant mogra blossoms, artisans adorn the bride's palms with timeless motifs celebrating love and prosperity.",
          attire: "Emerald Silk, Pastel Rose & Handcrafted Floral Jewelry",
          photos: {
            "mehendi-courtyard": {
              title: "Bride by the Lotus Pond",
              subtitle: "Zenana Garden • Afternoon Grace",
              alt: "Indian bride smiling in an emerald lehenga beside a lotus pond during her Mehendi ceremony",
            },
            "mehendi-hands": {
              title: "Intricate Bridal Henna & Polki",
              subtitle: "Intertwined Promises • Kundan Bangles",
              alt: "Close-up of bride and groom hands intertwined with intricate bridal mehendi and gold polki rings",
            },
          },
        },
        sangeet: {
          badge: "Ceremony 03 • Starlit Gala",
          title: "Sangeet — Royal Dance & Sufi Night",
          dateTime: "Dec 18 • 07:30 PM",
          venue: "The Grand Palace Amphitheatre",
          description:
            "As twilight deepens into velvet plum skies, classical Kathak twirls, choreographed family performances, and soulful Sufi rhythms light up the palace lawns.",
          attire: "Deep Plum Zardozi, Mirrorwork & Midnight Bandhgalas",
          photos: {
            "sangeet-swirl": {
              title: "Swirl of Silk & Zari",
              subtitle: "Classical Sangeet Showcase • Grand Stage",
              alt: "Indian classical dancer twirling in a deep plum and gold brocade lehenga during Sangeet",
            },
            "sangeet-stage": {
              title: "Rhythm Under the Spotlights",
              subtitle: "Kathak & Sufi Evening • Palace Amphitheatre",
              alt: "Performer bathed in warm stage light during the royal Sangeet celebration",
            },
          },
        },
        wedding: {
          badge: "Ceremony 04 • Vivah Sanskar",
          title: "Wedding — Varmala & Sacred Pheras",
          dateTime: "Dec 19 • 04:30 PM",
          venue: "Lakefront Mandap Pavilion",
          description:
            "Beneath crystal chandeliers and sacred Vedic chants, the couple exchange rose-and-jasmine garlands, tie the sacred thread, and walk seven steps around the holy fire.",
          attire: "Royal Heirlooms, Crimson & Plum Silks, Heritage Safas",
          photos: {
            "wedding-varmala": {
              title: "The Royal Varmala Exchange",
              subtitle: "Golden Mandap • Chandelier Glow",
              alt: "Indian bride and groom exchanging floral varmala garlands beneath a golden palace chandelier",
            },
            "wedding-ritual": {
              title: "Tying the Sacred Raksha Sutra",
              subtitle: "Vedic Rituals • Eternal Bond",
              alt: "Close-up of bride's henna-adorned hand tying the sacred red thread onto the groom's wrist",
            },
          },
        },
      },
    },
    film: {
      tag: "Cinema & Memories",
      title: "The Royal Wedding Film",
      subtitle:
        "Press play to experience our curated celebration reel — golden Udaipur sunsets, sacred rituals, and timeless moments in motion.",
      badge: "4K Heritage Reel • Udaipur",
      filmTitle: "Devika & Rohan — A Royal Udaipur Prelude",
      filmCaption: "Captured across Lake Pichola, Zenana Courtyard & The Grand Mandap Pavilion",
      playCta: "Play Wedding Film",
      pauseCta: "Pause",
      muteCta: "Mute",
      unmuteCta: "Unmute",
      replayCta: "Replay",
      fullscreenCta: "Fullscreen",
      durationLabel: "0:15 Highlight Reel",
      unsupportedText: "Your browser does not support HTML5 video playback.",
      emptyTitle: "Wedding Film Coming Soon",
      emptyDescription:
        "Our wedding highlight reel is being curated. Until then, explore our timeless pre-wedding and ceremony portraits below.",
      emptyCta: "Explore Photo Gallery",
    },
    itinerary: {
      tag: "Celebration Program",
      title: "The Royal Itinerary",
      attireLabel: "Attire:",
      viewGalleryCta: "View Ceremony Photos →",
      eventTypeLabels: {
        ENGAGEMENT: "Engagement",
        MEHENDI: "Mehendi",
        HALDI: "Haldi",
        SANGEET: "Sangeet",
        WEDDING: "Wedding Ceremony",
        RECEPTION: "Reception",
        OTHER: "Celebration",
      },
      items: [
        {
          ceremonyKey: "haldi",
          pill: "Day 01 • Morning",
          date: "Dec 17",
          title: "Surya Courtyard Haldi & Floral Shower",
          time: "10:30 AM onwards",
          location: "Surya Marble Courtyard",
          attire: "Sunlit Yellow & Ivory Chikankari",
        },
        {
          ceremonyKey: "mehendi",
          pill: "Day 01 • Afternoon",
          date: "Dec 17",
          title: "Lotus Courtyard Mehendi & High Tea",
          time: "04:00 PM onwards",
          location: "Zenana Garden Courtyard",
          attire: "Pastel Festive & Floral Silks",
        },
        {
          ceremonyKey: "sangeet",
          pill: "Day 02 • Music Night",
          date: "Dec 18",
          title: "Royal Sangeet & Sufi Gala",
          time: "07:30 PM • Starlit Amphitheatre",
          location: "The Grand Palace Lawns",
          attire: "Royal Shimmer, Mirrorwork & Bandhgalas",
        },
        {
          ceremonyKey: "wedding",
          pill: "Day 03 • Auspicious Union",
          date: "Dec 19",
          title: "The Vivah Sanskar & Pheras",
          time: "04:30 PM • Sunset Varmala",
          location: "Lakefront Mandap Pavilion",
          attire: "Traditional Royal Heirlooms & Turbans",
        },
      ],
    },
    venue: {
      tag: "Sanctuary of Royalty",
      title: "The Royal Lake Palace",
      badge: "Udaipur, Rajasthan",
      name: "Lake Palace & Jagmandir Island",
      location: "Lake Pichola, Udaipur, Rajasthan 313001",
      description:
        "Floating gracefully upon the serene mirrors of Lake Pichola, this eighteenth-century white marble marvel was originally commissioned as a summer pleasure palace for Maharana Jagat Singh II. We are honoured to welcome you to this timeless bastion of hospitality.",
      highlights: [
        "Exclusive royal boat transfer across Lake Pichola for all guests",
        "Maharana Pratap Airport (UDR) is 40 minutes via dedicated concierge chauffeurs",
        "Palace heritage suites reserved with royal concierge on site",
      ],
      mapsCta: "Open in Google Maps →",
      imageAlt: "White marble Lake Palace glowing with golden lights reflected in Lake Pichola at twilight",
    },
    rsvp: {
      tag: "Graciously Request",
      title: "Kindly Confirm Your Presence",
      subtitle:
        "Your prayers, love, and presence are the sweetest blessing for our auspicious union.",
      successTitle: "Namaste & Warmest Thanks!",
      successDesc:
        "Your RSVP response has been joyfully recorded in the royal registry. Our hospitality desk will share your personalized itinerary booklet and boat transit pass via email.",
      offlineSuccessTitle: "RSVP Saved as Offline Backup",
      offlineSuccessDesc:
        "The live registry could not be reached right now, so your RSVP response has been safely saved on this device.",
      submitAnother: "Submit another response",
      submittingButton: "Confirming Royal RSVP...",
      errorFallback: "Could not submit your RSVP. Please check your details and try again.",
      attendingQuestion: "Will You Attend the Festivities?",
      acceptOption: "Joyfully Accept & Attend",
      declineOption: "Regretfully Decline With Blessings",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. Maharaja Vikramaditya",
      emailLabel: "Email Address",
      emailPlaceholder: "name@example.com",
      phoneLabel: "WhatsApp Contact Number",
      phonePlaceholder: "+91 98765 43210",
      guestCountLabel: "Attending Guest Count",
      guestCountOptions: {
        one: "1 Person (Self)",
        two: "2 Persons (Couple)",
        three: "3 Persons (Family)",
        fourPlus: "4+ Persons",
      },
      dietaryLabel: "Dietary & Feast Preference",
      dietaryOptions: {
        vegetarian: "Pure Vegetarian Feast",
        jain: "Jain Gourmet (No root vegetables)",
        nonVegetarian: "Continental & Royal Awadhi (Non-Veg)",
        vegan: "Vegan Cuisine",
      },
      wishesLabel: "Warm Wishes or Song Request",
      wishesPlaceholder:
        "Share a sweet memory, congratulatory prayer, or a dance track request...",
      submitButton: "Confirm Royal RSVP • Send Response",
    },
    lightbox: {
      closeLabel: "Close photo lightbox",
      prevLabel: "Previous photo",
      nextLabel: "Next photo",
      dialogLabel: "Wedding photo viewer",
    },
    footer: {
      meta: "December 2026 • The Royal Lake Palace, Udaipur",
      ourStory: "Our Story",
      gallery: "Pre-Wedding",
      ceremonies: "Ceremonies",
      film: "Wedding Film",
      events: "Events",
      palace: "The Palace",
      rsvp: "RSVP",
      coordinatorDashboard: "Coordinator Dashboard",
      agencySignIn: "Agency Sign In",
      copyright:
        "Designed with luxury and precision by AURA Wedding SaaS Management OS • All celebrations preserved in perpetuity.",
    },
  },
  mr: {
    defaultBride: "देविका राणावत",
    defaultGroom: "रोहन सिंघानिया",
    nav: {
      brandSubtitle: "मंगलमय विवाह सोहळा",
      ourStory: "आमची प्रेमकहाणी",
      gallery: "आठवणींचा नजराणा",
      ceremonies: "मंगलमय सोहळे",
      film: "विवाह चित्रफीत",
      schedule: "कार्यक्रम पत्रिका",
      venue: "विवाहस्थळ",
      rsvp: "उपस्थिती कळवा",
      rsvpCta: "उपस्थिती कळवा",
      dashboard: "डॅशबोर्ड",
      dashboardTitle: "आयोजक डॅशबोर्डवर जा",
      signIn: "साइन इन",
      signInTitle: "आयोजक व नियोजक लॉगिन",
      mobileToggleLabel: "नेव्हिगेशन मेनू उघडा किंवा बंद करा",
      languageGroupLabel: "भाषा निवड",
      mobileRsvpConfirm: "आपली उपस्थिती कळवा",
      mobileRsvpNow: "आत्ताच उपस्थिती नोंदवा",
      mobileOpenDashboard: "डॅशबोर्ड उघडा",
      mobileOrganizerSignIn: "आयोजक साइन इन",
    },
    heroVideo: {
      muteLabel: "पार्श्वभूमी आवाज बंद करा",
      unmuteLabel: "पार्श्वभूमी आवाज सुरू करा",
      customizeToggle: "पार्श्वभूमी व्हिडिओ",
      urlPlaceholder: "कस्टम .mp4 व्हिडिओ लिंक पेस्ट करा...",
      applyUrlCta: "लावून पहा",
      uploadLabel: "लोकल व्हिडिओ अपलोड करा",
      resetCta: "मूळ स्वरूप",
      fallbackBadge: "छायाचित्र पार्श्वभूमी",
    },
    cardDeck: {
      tag: "सस्नेह निमंत्रण दालन",
      title: "मंगलमय लग्नपत्रिकेची पानोपानी सफर",
      subtitle:
        "एक-एक पान उलगडत जाणारी आमची भावनिक लग्नपत्रिका — श्री गणेशाचे वंदन, सस्नेह निमंत्रण, प्रेमकविता आणि मंगल सोहळ्यांची झलक.",
      prevCta: "मागील",
      nextCta: "पुढील",
      pauseAutoCta: "थांबवा",
      playAutoCta: "स्वयं-चालवा",
      cardLabel: "पान",
      cards: {
        oneTag: "०१ • मंगलमय स्वागत",
        oneHeading: "॥ श्री गणेशाय नमः ॥",
        oneSubheading: "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥",
        oneVerse:
          "“विघ्नहर्त्या गणरायाच्या चरणी वंदन करून, सनई-चौघड्यांच्या मंगल सुरांत या आनंदोत्सवाची गोड सुरुवात! आपणा सर्वांचे मनःपूर्वक स्वागत.”",
        twoTag: "०२ • सस्नेह निमंत्रण",
        twoHeading: "आपली उपस्थिती प्रार्थनीय आहे",
        twoSubheading: "मंगलमय विवाह सोहळा • शुभाशीर्वाद प्रार्थनीय",
        twoVerse:
          "“पाहुणे तुम्ही आमुच्या हृदयाचे मानकरी, तुमच्या स्नेहानेच सजेल ही लग्नसराई न्यारी!” दोन्ही परिवारांच्या वतीने आपणास स्नेहपूर्वक आमंत्रण.",
        threeTag: "०३ • आमची प्रेमकहाणी",
        threeHeading: "दोन श्वासांची एकच लय",
        threeSubheading: "चारोळी आणि प्रेमाचा गोड शेर",
        threeVerse:
          "“नजरेतून जुळलेली ती मूक ओढ होती, शब्दांविना जडलेली एक गोड गाठ होती | हात तुझा हाती घेऊन चालायची हीच गोड आस, प्रत्येक श्वासात राहो कायम तुझाच सहवास!”",
        fourTag: "०४ • मंगलमय कार्यक्रम व शुभाशीर्वाद",
        fourHeading: "हळदी, शुभविवाह अन् स्वागत समारंभ",
        fourSubheading: "सप्तपदीची सात पावले अन् आनंदाची उधळण",
        fourVerse:
          "“हळदीच्या सोनेरी रंगापासून ‘शुभमंगल सावधान!’च्या गजरापर्यंत आणि स्वागत समारंभातील आपल्या शुभाशीर्वादांपर्यंत प्रत्येक क्षण खास आहे!”",
        fourCeremonies: ["हळदी समारंभ", "शुभविवाह • शुभमंगल सावधान!", "स्वागत समारंभ • शुभाशीर्वाद"],
      },
    },
    hero: {
      pill: "॥ श्री गणेशाय नमः ॥ • मंगलमय स्वागत",
      inviteLead:
        "सस्नेह निमंत्रण! मंगलमय सनई-चौघड्यांच्या सुरांत आणि दोन्ही परिवारांच्या अपार आनंदाने नटलेल्या या मंगलमय विवाह सोहळ्यास आपली उपस्थिती प्रार्थनीय आहे. आपल्या स्नेहाचा आणि शुभाशीर्वादाचा अनमोल ठेवा देण्यासाठी जरूर पधारावे, हीच नम्र विनंती.",
      venueLocation: "द रॉयल लेक पॅलेस अँड फोर्ट, उदयपूर",
      countdownTitle: "शुभक्षणांची आतुरता • सप्तपदीची मंगल घटिका समीप येते आहे...",
      days: "दिवस",
      hours: "तास",
      minutes: "मिनिटे",
      seconds: "सेकंद",
      ctaRsvp: "आपली उपस्थिती कळवा",
      ctaItinerary: "मंगलमय कार्यक्रम पहा",
      ctaFilm: "आठवणींची चित्रफीत पहा",
      coupleImageAlt: "फुलांच्या सुंदर कमानीखाली संध्याकाळच्या मंगल प्रकाशात उभे असलेले वधू आणि वर",
      loadingDetails: "मंगलमय विवाह सोहळ्याची माहिती सज्ज होत आहे...",
      notFoundNotice: "विवाह सोहळ्याची झलक दर्शविली जात आहे (विनंती केलेली लिंक सापडली नाही).",
    },
    quote: {
      text: "“दोन श्वासांची एकच लय, दोन हृदयांचा गोड संगम | सप्तपदीच्या सात पावलांनी सुरू होतो सहजीवनाचा सुवर्ण क्रम || जुळती मने, फुलती स्वप्ने, स्नेहाच्या या मंगल वेळेला | आपल्या शुभाशीर्वादानेच लाभेल अखंड तेज या नवजीवनाला!”",
      sub: "— आमची प्रेमकहाणी • सप्तपदीचे अतूट ऋणानुबंध",
    },
    story: {
      tag: "आमची प्रेमकहाणी",
      title: "दोन मनांचा मंगलमय प्रवास",
      showcaseBadge: "सप्तपदीची गोड चाहूल • दोघांचे एक स्वप्न",
      showcaseVerse:
        "“तुझ्या हातात हात देऊन चालायची हीच गोड आस, प्रत्येक श्वासात राहो कायम स्नेहाचा हा सहवास!”",
      showcaseCta: "मोठे छायाचित्र पहा",
      items: [
        {
          date: "पहिली ओळख • गोड सुरुवात",
          heading: "पहिल्या भेटीचा सुगंध",
          description:
            "“नजरेने नजरेशी केलेली ती मूक साद होती, शब्दांविना जडलेली एक गोड आठवण खास होती!” औपचारिक ओळखीतून सुरू झालेला संवाद तासन्‌तास रंगत गेला आणि दोन मने नकळत एकाच स्वप्नाच्या वाटेवर आली.",
        },
        {
          date: "हृदयाची कबुली • आयुष्यभराची साथ",
          heading: "चांदण्या रात्रीचे वचन",
          description:
            "“हात तुझा हाती घेऊन चालायची हीच गोड आस, प्रत्येक श्वासात राहो कायम तुझाच सहवास!” शांत संध्याकाळी, निसर्गाच्या साक्षीने आयुष्यभराच्या सोबतीचे वचन मागितले आणि मनभरून आलेल्या होकाराने नात्याला नवे तेज लाभले.",
        },
        {
          date: "शुभमंगल क्षण • नवजीवनाची पहाट",
          heading: "अतूट सप्तपदीचा सोहळा",
          description:
            "“सात फेऱ्यांनी बांधली जाईल जन्माची गोड गाठ, सुखा-दुःखात अखंड राहील आपल्या दोघांची वाट!” आप्तेष्टांच्या मायेत, मंगल अग्नीच्या साक्षीने आणि वडीलधाऱ्यांच्या शुभाशीर्वादाने आम्ही नवजीवनात पाऊल ठेवत आहोत.",
        },
      ],
    },
    gallery: {
      tag: "आठवणींचा नजराणा",
      title: "हळव्या क्षणांची सोनेरी चौकट",
      subtitle:
        "“क्षण सरून जातात, पण कॅमेऱ्यात टिपलेले हसू अन् नजरेतली चमक आयुष्यभर सोबत राहते...” विवाह सोहळ्यापूर्वीच्या काही गोड आणि अविस्मरणीय क्षणांचा हा स्नेहमय नजराणा.",
      viewPhoto: "आठवण पहा",
      items: {
        "prewedding-boat": {
          title: "सूर्यास्ताच्या सुवर्ण छटांत नौकाविहार",
          subtitle: "लाटांची गोड साथ • निवांत संध्याकाळ",
          alt: "सूर्यास्ताच्या सोनेरी प्रकाशात सरोवरातील कोरीव नौकेत बसलेले वधू आणि वर",
        },
        "prewedding-arches": {
          title: "हातात हात, अन् स्वप्नांची वाट",
          subtitle: "ऐतिहासिक कमानी • सहजीवनाची पावले",
          alt: "ऐतिहासिक राजवाड्याच्या कोरीव कमानींखालून हातात हात घालून चालणारे वधू आणि वर",
        },
        "prewedding-mogra": {
          title: "मोगऱ्याचा दरवळ अन् स्मितहास्याची बहार",
          subtitle: "मोगरा सज्जा • दिव्यांचा उबदार प्रकाश",
          alt: "मोगरा आणि गुलाबाच्या फुलांच्या कमानीखाली आनंदात हसणारे वधू आणि वर",
        },
        "prewedding-jharokha": {
          title: "झरोक्यातून बहरलेल्या मूक गुजगोष्टी",
          subtitle: "संधिप्रकाश • नयनांतील भाव",
          alt: "संध्याकाळी सरोवराकडे पाहणाऱ्या कोरीव झरोख्यात उभे असलेले वधू आणि वर",
        },
      },
    },
    ceremonies: {
      tag: "मंगलमय कार्यक्रम",
      title: "रंग, सूर अन् संस्कारांचा उत्सव",
      subtitle:
        "“हळदीच्या पिवळ्या रंगापासून सप्तपदीच्या पवित्र अग्नीपर्यंत, प्रत्येक विधीत आहे आपुलकीचा अन् आनंदाचा रंग!” आमच्या मंगलमय विवाह सोहळ्यातील प्रत्येक टप्प्याची ही प्रेमळ झलक.",
      viewMoments: "क्षण मोठे करून पहा",
      attireLabel: "पसंतीची वेशभूषा:",
      sections: {
        haldi: {
          badge: "सोहळा ०१ • सुवर्ण मंगल विधी",
          title: "हळदी समारंभ — पिवळ्या रंगाची सोनेरी उधळण",
          dateTime: "१७ डिसेंबर • सकाळी १०:३०",
          venue: "सूर्य मार्बल कोर्टयार्ड",
          description:
            "“हळद लागली पिवळी पिवळी, गाली खुलली लाली गोड | हास्य, गाणी अन् आशीर्वादाने या सकाळला लाभली आनंदाची जोड!” झेंडूच्या फुलांचा वर्षाव, चंदनाचा सुगंध आणि आप्तेष्टांच्या खोडकर हसण्याने रंगणारा हा चैतन्यमय हळदी सोहळा.",
          attire: "पिवळी रेशमी वस्त्रे, आयव्हरी चिकनकारी आणि ताज्या फुलांचे दागिने",
          photos: {
            "haldi-urlis": {
              title: "झेंडूच्या पाकळ्या अन् आनंदाची कारंजी",
              subtitle: "हळदीचा मळा • स्नेहीजनांचा उत्साह",
              alt: "झेंडूच्या फुलांच्या वर्षावात पितळी उरलीमध्ये बसून मनमुराद हसणारे वधू आणि वर",
            },
            "haldi-thali": {
              title: "मंगलमय हळदी-चंदनाची थाळी",
              subtitle: "हळद, गुलाबपाकळ्या अन् सौभाग्याचे लेणे",
              alt: "हळद, चंदन, गुलाब आणि झेंडूच्या फुलांनी सजवलेली पारंपरिक पितळी थाळी",
            },
          },
        },
        mehendi: {
          badge: "सोहळा ०२ • सौभाग्याचे रंग",
          title: "मेहंदी समारंभ — मेंदीच्या पानांवर उमटलेले नाव",
          dateTime: "१७ डिसेंबर • सायंकाळी ०४:००",
          venue: "जनाना लोटस गार्डन",
          description:
            "“मेंदीच्या हिरव्या पानांतून खुलतो प्रीतीचा गडद रंग, सनई-ढोलकीच्या तालावर मन होते आनंदाने दंग!” मोगऱ्याच्या सुगंधात आणि गोड गीतांच्या सुरांत, वधूच्या तळहातावर सौभाग्याची आणि प्रेमाची नाजूक नक्षी सजते.",
          attire: "पाचू हिरवी पैठणी वा रेशमी वस्त्रे, पेस्टल गुलाबी आणि फुलांचे अलंकार",
          photos: {
            "mehendi-courtyard": {
              title: "कमळ तळ्याकाठी मेंदीची लाली",
              subtitle: "हिरवेगार प्रांगण • मोगऱ्याचा गंध",
              alt: "कमळाच्या तळ्याशेजारी मेहंदी समारंभात आनंदाने हसणारी वधू",
            },
            "mehendi-hands": {
              title: "नाजूक मेंदी अन् प्रीतीचे बंध",
              subtitle: "तळहातावरील नक्षी • पारंपरिक अलंकार",
              alt: "नक्षीदार मेहंदी काढलेले वधूचे हात आणि पारंपरिक कुंदन कंगन",
            },
          },
        },
        sangeet: {
          badge: "सोहळा ०३ • स्वर-तालांची मैफल",
          title: "संगीत रजनी — सुरांच्या चांदण्यात नृत्यबहार",
          dateTime: "१८ डिसेंबर • रात्री ०७:३०",
          venue: "द ग्रँड पॅलेस अँम्फीथिएटर",
          description:
            "“चमकत्या ताऱ्यांखाली आज सूर अन् ताल जुळतील, कुटुंबाच्या आनंदात आज सारीच पावले थिरकतील!” ढोलकीची थाप, गोड गाणी आणि दोन्ही परिवारांच्या स्नेहपूर्ण सादरीकरणांनी सजणारी ही अविस्मरणीय रात्र.",
          attire: "उत्सवी झगमगाट, जरदोजी लेहंगा, पारंपरिक जॅकेट व बंदगळा",
          photos: {
            "sangeet-swirl": {
              title: "रेशमी घागऱ्याचा तालबद्ध फेर",
              subtitle: "नृत्याची बहार • संगीत संध्या",
              alt: "संगीत समारंभात सुंदर रेशमी लेहंग्यात नृत्य करणारी कलाकार",
            },
            "sangeet-stage": {
              title: "सुरांच्या प्रकाशझोतात रंगलेली मैफल",
              subtitle: "कथ्थक आणि सुफी गीतांची जादू",
              alt: "संगीत संध्येतील उबदार प्रकाशझोतातील नृत्य सादरीकरण",
            },
          },
        },
        wedding: {
          badge: "सोहळा ०४ • शुभमंगल सावधान!",
          title: "शुभविवाह — मंगलाष्टके, सप्तपदी अन् स्वागत समारंभ",
          dateTime: "१९ डिसेंबर • सायंकाळी ०४:३०",
          venue: "लेकफ्रंट मंडप पॅव्हेलियन",
          description:
            "“अंतरपाट सरताच जुळतील दोन मनांचे सूर, मंगलाष्टकांच्या घोषात दरवळेल मांगल्याचा पूर! ‘शुभमंगल सावधान!’च्या गजरात सप्तपदीची सात पावले चालताच, स्वागत समारंभात आपल्या शुभाशीर्वादांनी बहरेल नवदाम्पत्याचे नवे विश्व.”",
          attire: "पारंपरिक पैठणी, शालू, रेशमी धोतर-कुर्ता आणि मराठमोळा फेटा",
          photos: {
            "wedding-varmala": {
              title: "वरमाला व शुभमंगल क्षणाची साक्ष",
              subtitle: "मंगलाष्टकांचे सूर • सुवर्ण मंडप",
              alt: "सोन्याच्या कमानीखालील मंडपात वरमाला घालणारे भारतीय वधू आणि वर",
            },
            "wedding-ritual": {
              title: "कंकण बंधन अन् जन्मोजन्मीचे वचन",
              subtitle: "वैदिक सप्तपदी • वडीलधाऱ्यांचे शुभाशीर्वाद",
              alt: "मेंदी सजलेल्या हाताने वराच्या मनगटावर पवित्र रक्षासूत्र बांधणारी वधू",
            },
          },
        },
      },
    },
    film: {
      tag: "शुभक्षण • व्हिडिओ झलक",
      title: "आठवणींची विवाह चित्रफीत",
      subtitle:
        "“शब्दांत न मावणारे भाव जेव्हा चलचित्रात उतरतात, तेव्हा प्रत्येक फ्रेममध्ये प्रेमाचे मंतरलेले क्षण झळकतात!” आमच्या उत्सवाची ही गोड झलक.",
      badge: "शुभक्षण • विशेष झलक",
      filmTitle: "मंगलमय विवाह सोहळ्याची मधुर झलक",
      filmCaption: "प्रेम, परंपरा आणि आनंदाच्या सुंदर क्षणांचे चलचित्र",
      playCta: "चित्रफीत पहा",
      pauseCta: "थांबवा",
      muteCta: "आवाज बंद",
      unmuteCta: "आवाज सुरू",
      replayCta: "पुन्हा पहा",
      fullscreenCta: "पूर्ण स्क्रीन",
      durationLabel: "०:१५ झलक",
      unsupportedText: "तुमचा ब्राउझर एचटीएमएल५ व्हिडिओ प्लेबॅकला सपोर्ट करत नाही.",
      emptyTitle: "लग्नसोहळ्याची चलचित्र झलक लवकरच येत आहे",
      emptyDescription:
        "मंगलमय क्षणांची चित्रफीत सध्या सज्ज होत आहे. तोपर्यंत ‘आठवणींचा नजराणा’ दालनातील सुंदर छायाचित्रांचा आनंद घ्या.",
      emptyCta: "आठवणींचा नजराणा पहा",
    },
    itinerary: {
      tag: "मंगलमय कार्यक्रम पत्रिका",
      title: "विवाह सोहळ्याचे वेळापत्रक",
      attireLabel: "वेशभूषा:",
      viewGalleryCta: "सोहळ्याचे क्षण पहा →",
      eventTypeLabels: {
        ENGAGEMENT: "साखरपुडा",
        MEHENDI: "मेहंदी समारंभ",
        HALDI: "हळदी समारंभ",
        SANGEET: "संगीत रजनी",
        WEDDING: "शुभविवाह सोहळा",
        RECEPTION: "स्वागत समारंभ",
        OTHER: "मंगलमय सोहळा",
      },
      items: [
        {
          ceremonyKey: "haldi",
          pill: "दिवस ०१ • सुवर्ण सकाळ",
          date: "१७ डिसें",
          title: "हळदी समारंभ व पुष्पवर्षाव",
          time: "सकाळी १०:३० पासून पुढे",
          location: "सूर्य मार्बल कोर्टयार्ड",
          attire: "पिवळी रेशमी वस्त्रे व फुलांचे दागिने",
        },
        {
          ceremonyKey: "mehendi",
          pill: "दिवस ०१ • हिरवा उत्सव",
          date: "१७ डिसें",
          title: "मेहंदी समारंभ व स्नेहभोजन",
          time: "सायंकाळी ०४:०० पासून पुढे",
          location: "जनाना गार्डन कोर्टयार्ड",
          attire: "पाचू हिरवे, पेस्टल रेशमी वस्त्रे",
        },
        {
          ceremonyKey: "sangeet",
          pill: "दिवस ०२ • संगीत मैफल",
          date: "१८ डिसें",
          title: "संगीत रजनी व नृत्य सोहळा",
          time: "रात्री ०७:३० • चांदणे प्रांगण",
          location: "द ग्रँड पॅलेस लॉन्स",
          attire: "उत्सवी जरदोजी व बंदगळा",
        },
        {
          ceremonyKey: "wedding",
          pill: "दिवस ०३ • शुभमंगल सावधान!",
          date: "१९ डिसें",
          title: "शुभविवाह व स्वागत समारंभ (शुभाशीर्वाद)",
          time: "सायंकाळी ०४:३० • मंगल लग्नघटी",
          location: "लेकफ्रंट मंडप पॅव्हेलियन",
          attire: "पैठणी, शालू व पारंपरिक फेटे",
        },
      ],
    },
    venue: {
      tag: "विवाहस्थळ • पावन प्रांगण",
      title: "आनंदाचा साक्षीदार — विवाहस्थळ",
      badge: "उदयपूर, राजस्थान",
      name: "द रॉयल लेक पॅलेस आणि जगमंदिर बेट",
      location: "पिचोला सरोवर, उदयपूर, राजस्थान ३१३००१",
      description:
        "“मायेची ऊब अन् आपुलकीची साद, तुमच्या येण्यानेच पूर्ण होईल आमचा हा आनंदमयी थाट!” पिचोला सरोवराच्या शांत पाण्यावर उभ्या असलेल्या या देखण्या संगमरवरी वास्तूत, आपल्या प्रियजनांच्या पावलांनी हे मंगल प्रांगण पावन व्हावे, हीच आमची मनापासून इच्छा आहे.",
      highlights: [
        "सर्व स्नेहीजन आणि पाहुण्यांसाठी सरोवरातून खास नौका प्रवासाची व्यवस्था",
        "महाराणा प्रताप विमानतळापासून (UDR) आदरातिथ्य वाहन सेवेद्वारे ४० मिनिटांचा सुखद प्रवास",
        "संपूर्ण सोहळ्यादरम्यान निवास व २४ तास आपुलकीची स्वागत सेवा उपलब्ध",
      ],
      mapsCta: "विवाहस्थळाचा मार्ग पहा →",
      imageAlt: "संध्याकाळी सरोवराच्या शांत पाण्यात प्रतिबिंबित होणारे प्रकाशमान विवाहस्थळ",
    },
    rsvp: {
      tag: "आपली उपस्थिती प्रार्थनीय आहे",
      title: "आपली उपस्थिती कळवा",
      subtitle:
        "“पाहुणे तुम्ही आमुच्या हृदयाचे मानकरी, तुमच्या स्नेहानेच सजेल ही लग्नसराई न्यारी!” आपली सुखद उपस्थिती कळवल्यास आम्हास आपले प्रेमाने व आस्थेने स्वागत करणे अधिक सोपे होईल.",
      successTitle: "मनःपूर्वक आभार आणि सस्नेह नमस्कार!",
      successDesc:
        "आपली उपस्थितीची नोंद आनंदाने स्वीकारण्यात आली आहे. आपली येण्याची वाट आम्ही डोळ्यांत प्राण आणून पाहत आहोत; आमचे आदरातिथ्य पथक लवकरच पुढील तपशील आपल्यापर्यंत पोहोचवेल.",
      offlineSuccessTitle: "आपला निरोप सुरक्षित जतन केला आहे",
      offlineSuccessDesc:
        "सध्या सर्व्हरशी संपर्क होऊ शकला नाही, तरीही आपली उपस्थितीची नोंद या डिव्हाइसवर सुरक्षित ठेवण्यात आली आहे.",
      submitAnother: "आणखी एक उपस्थिती नोंदवा",
      submittingButton: "आपली नोंद पाठवत आहोत...",
      errorFallback: "क्षमा करा, नोंद पूर्ण होऊ शकली नाही. कृपया माहिती तपासून पुन्हा प्रयत्न करा.",
      attendingQuestion: "आपण या मंगलमय विवाह सोहळ्यास उपस्थित राहणार का?",
      acceptOption: "होय, आनंदाने व शुभाशीर्वादांसह उपस्थित राहणार",
      declineOption: "व्यग्रतेमुळे येऊ शकत नाही, मनःपूर्वक शुभाशीर्वाद!",
      fullNameLabel: "आपले संपूर्ण नाव",
      fullNamePlaceholder: "उदा. श्री. व सौ. देशमुख परिवार",
      emailLabel: "ईमेल पत्ता",
      emailPlaceholder: "name@example.com",
      phoneLabel: "व्हॉट्सॲप संपर्क क्रमांक",
      phonePlaceholder: "+91 98765 43210",
      guestCountLabel: "उपस्थित राहणाऱ्या सदस्यांची संख्या",
      guestCountOptions: {
        one: "१ व्यक्ती (स्वतः)",
        two: "२ व्यक्ती (दाम्पत्य)",
        three: "३ व्यक्ती (कुटुंब)",
        fourPlus: "४ किंवा अधिक सदस्य",
      },
      dietaryLabel: "भोजनाची आवड",
      dietaryOptions: {
        vegetarian: "शुद्ध शाकाहारी सात्त्विक भोजन",
        jain: "जैन विशेष भोजन (कंदमुळे विरहित)",
        nonVegetarian: "कॉन्टिनेंटल आणि शाही (मांसाहारी)",
        vegan: "पूर्णपणे वनस्पतीजन्य (व्हेगन) भोजन",
      },
      wishesLabel: "नवदाम्पत्यासाठी शुभाशीर्वाद किंवा आवडते गाणे",
      wishesPlaceholder:
        "नवदाम्पत्यासाठी दोन गोड शब्दांत शुभाशीर्वाद, एखादी आठवण किंवा संगीत संध्येसाठी आवडते गाणे लिहा...",
      submitButton: "उपस्थिती कळवा • स्नेहपूर्ण प्रतिसाद पाठवा",
    },
    lightbox: {
      closeLabel: "फोटो दालन बंद करा",
      prevLabel: "मागील छायाचित्र",
      nextLabel: "पुढील छायाचित्र",
      dialogLabel: "आठवणींचा नजराणा — छायाचित्र दर्शक",
    },
    footer: {
      meta: "सस्नेह निमंत्रण • मंगलमय विवाह सोहळा • आपली उपस्थिती प्रार्थनीय आहे",
      ourStory: "आमची प्रेमकहाणी",
      gallery: "आठवणींचा नजराणा",
      ceremonies: "मंगलमय सोहळे",
      film: "विवाह चित्रफीत",
      events: "कार्यक्रम",
      palace: "विवाहस्थळ",
      rsvp: "उपस्थिती कळवा",
      coordinatorDashboard: "समन्वयक डॅशबोर्ड",
      agencySignIn: "एजन्सी साइन इन",
      copyright:
        "मनःपूर्वक आभार! आपल्या अनमोल वेळेबद्दल, असीम प्रेमाबद्दल आणि वडीलधाऱ्यांच्या शुभाशीर्वादांबद्दल दोन्ही परिवार सदैव ऋणी आहेत. “तुमच्या साक्षीने बहरले हे नवे नाते, तुमच्या आशीर्वादातच लाभले आयुष्याला खरे सोन्याचे पान!”",
    },
  },
};
