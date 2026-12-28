// Navigation Data for Corporate & Gift Items Portal
// Exactly aligned with Gifting Solutions navigation requirements

export const SERVICES_DATA = [
  {
    id: "corporate-gifting",
    title: "Corporate Gifting",
    subtitle: "Custom Logo & Executive Hampers",
    description: "Premium curated gift hampers, executive tech kits, and personalized corporate gifts with official B2B GST tax billing.",
    icon: "fa-solid fa-briefcase",
    tag: "High Volume",
    link: "/products?search=Corporate",
  },
  {
    id: "employee-gifting",
    title: "Employee Gifting",
    subtitle: "Joining Kits & Rewards",
    description: "Welcome day one kits, work anniversary mementos, quarterly excellence rewards, and festive bonuses.",
    icon: "fa-solid fa-users",
    tag: "HR Fav",
    link: "/products?search=Employee",
  },
  {
    id: "return-gifting",
    title: "Return Gifting",
    subtitle: "Weddings & Celebrations",
    description: "Memorable return gifts and bespoke packaging for weddings, housewarmings, anniversaries, and family celebrations.",
    icon: "fa-solid fa-gift",
    tag: "Custom Packaging",
    link: "/products?search=Gifting",
  },
  {
    id: "conference-events-gifting",
    title: "Conference/Events Gifting",
    subtitle: "Summits & Delegate Swag",
    description: "Custom delegate swag bags, keynote speaker mementos, seminar notebooks, lanyards, and event merchandise.",
    icon: "fa-solid fa-calendar-check",
    tag: "Quick Turnaround",
    link: "/products?search=Event",
  },
];

export const GIFTING_CATEGORIES = [
  {
    id: "bags",
    name: "Bags",
    icon: "fa-solid fa-briefcase",
    badge: "Popular",
    description: "Durable travel luggage, executive backpacks, eco jute bags, and stylish everyday totes for corporate gifting.",
    subcategories: [
      { name: "Jute Bag", query: "Jute Bag", icon: "fa-solid fa-leaf" },
      { name: "Canva Bags", query: "Canva Bags", icon: "fa-solid fa-bag-shopping" },
      { name: "Backpack", query: "Backpack", icon: "fa-solid fa-shield-halved" },
      { name: "Duffle Bag", query: "Duffle Bag", icon: "fa-solid fa-suitcase-rolling" },
      { name: "Gym Bag", query: "Gym Bag", icon: "fa-solid fa-dumbbell" },
      { name: "Trolly Bag", query: "Trolly Bag", icon: "fa-solid fa-plane-departure" },
      { name: "Women Hand Bags", query: "Women Hand Bags", icon: "fa-solid fa-gem" },
      { name: "Carry Bags", query: "Carry Bags", icon: "fa-solid fa-box-archive" },
      { name: "Laptop Bags", query: "Laptop Bags", icon: "fa-solid fa-laptop" },
      { name: "Travel Organizers", query: "Travel Organizers", icon: "fa-solid fa-suitcase" },
      { name: "Cross Body Bags", query: "Cross Body Bags", icon: "fa-solid fa-bag-shopping" },
      { name: "Waist Pouch", query: "Waist Pouch", icon: "fa-solid fa-bag-shopping" },
      { name: "Kids Luggage", query: "Kids Luggage", icon: "fa-solid fa-child" },
      { name: "Travel Pillows", query: "Travel Pillows", icon: "fa-solid fa-plane" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
    leadTime: "3–5 Days Turnaround",
  },
  {
    id: "bottles",
    name: "Bottles",
    icon: "fa-solid fa-bottle-water",
    badge: "Best Seller",
    description: "Ergonomic temperature-retention flasks, eco-friendly bamboo bottles, and pure copper vessels with custom laser engraving.",
    subcategories: [
      { name: "Aluminium", query: "Aluminium Bottle", icon: "fa-solid fa-flask" },
      { name: "Stainless Steel", query: "Stainless Steel Bottle", icon: "fa-solid fa-shield" },
      { name: "Single & Double Insulated", query: "Insulated Bottle", icon: "fa-solid fa-temperature-arrow-down" },
      { name: "Glass Bottles", query: "Glass Bottle", icon: "fa-solid fa-wine-bottle" },
      { name: "Bamboo", query: "Bamboo Bottle", icon: "fa-solid fa-tree" },
      { name: "Copper", query: "Copper Bottle", icon: "fa-solid fa-ring" },
      { name: "Plastic Bottles", query: "Plastic Bottles", icon: "fa-solid fa-bottle-water" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80",
    leadTime: "Laser Engraved in 48 Hours",
  },
  {
    id: "mugs",
    name: "Mugs",
    icon: "fa-solid fa-mug-hot",
    badge: "Trending",
    description: "Premium ceramic desk mugs with natural cork bases, insulated travel tumblers, and double-wall temperature keepers.",
    subcategories: [
      { name: "Ceramic Mugs", query: "Ceramic Mug", icon: "fa-solid fa-mug-hot" },
      { name: "Travel Tumblers", query: "Travel Tumbler", icon: "fa-solid fa-temperature-arrow-down" },
      { name: "Cork Base Mugs", query: "Cork Base Mug", icon: "fa-solid fa-mug-saucer" },
      { name: "Stainless Steel Mugs", query: "Steel Mug", icon: "fa-solid fa-shield" },
      { name: "Glass Coffee Mugs", query: "Glass Mug", icon: "fa-solid fa-whiskey-glass" },
      { name: "Bamboo Mugs", query: "Bamboo Mug", icon: "fa-solid fa-leaf" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80",
    leadTime: "UV Logo Print Available",
  },
  {
    id: "key-chains",
    name: "Key Chains",
    icon: "fa-solid fa-key",
    badge: "Budget Friendly",
    description: "Cost-effective promotional giveaways, handcrafted genuine leather key rings, and engraved metal key chains.",
    subcategories: [
      { name: "Rubber", query: "Rubber Key Chain", icon: "fa-solid fa-shapes" },
      { name: "Plastic", query: "Plastic Key Chain", icon: "fa-solid fa-cube" },
      { name: "Metal", query: "Metal Key Chain", icon: "fa-solid fa-wrench" },
      { name: "Leather", query: "Leather Key Chain", icon: "fa-solid fa-tag" },
      { name: "Wooden", query: "Wooden Key Chain", icon: "fa-solid fa-tree" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1589578527966-fdac0f44566c?w=600&auto=format&fit=crop&q=80",
    leadTime: "MOQ: 50 Units",
  },
  {
    id: "pen",
    name: "Pen",
    icon: "fa-solid fa-pen-nib",
    badge: "Executive",
    description: "Sleek metal rollerballs, wooden gift pens, touch stylus pens, and luxury presentation box sets for signing milestones.",
    subcategories: [
      { name: "Rubber", query: "Rubber Pen", icon: "fa-solid fa-pen" },
      { name: "Plastic", query: "Plastic Pen", icon: "fa-solid fa-pencil" },
      { name: "Metal", query: "Metal Pen", icon: "fa-solid fa-pen-fancy" },
      { name: "Leather", query: "Leather Pen", icon: "fa-solid fa-marker" },
      { name: "Wooden", query: "Wooden Pen", icon: "fa-solid fa-feather" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600&auto=format&fit=crop&q=80",
    leadTime: "Individual Name Engraving",
  },
  {
    id: "diary-notebooks",
    name: "Diary/Note Books",
    icon: "fa-solid fa-book-bookmark",
    badge: "Corporate Staple",
    description: "Executive dated diaries, soft-touch notebooks, and multi-functional organizers with magnetic clasps and pen loops.",
    subcategories: [
      { name: "Spiral", query: "Spiral Notebook", icon: "fa-solid fa-bars-staggered" },
      { name: "Diaries", query: "Executive Diary", icon: "fa-solid fa-book" },
      { name: "Notebooks", query: "Leather Notebook", icon: "fa-solid fa-book-open" },
      { name: "Power Bank Diaries", query: "Power Bank Diaries", icon: "fa-solid fa-battery-full" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80",
    leadTime: "Custom Debossed Logo",
  },
  {
    id: "apparels",
    name: "Apparels",
    icon: "fa-solid fa-shirt",
    badge: "Team Wear",
    description: "Premium 100% bio-wash cotton round necks, breathable polo collared t-shirts, all-weather jackets, and branded hoodies.",
    subcategories: [
      { name: "Round Neck", query: "Round Neck T-Shirt", icon: "fa-solid fa-shirt" },
      { name: "POLO T-Shirt", query: "POLO T-Shirt", icon: "fa-solid fa-vest" },
      { name: "Jackets", query: "Corporate Jacket", icon: "fa-solid fa-vest-patches" },
      { name: "Hoodies", query: "Warm Hoodie", icon: "fa-solid fa-mitten" },
      { name: "Rain Coats", query: "Rain Coat", icon: "fa-solid fa-cloud-showers-heavy" },
      { name: "Sweatshirts", query: "Sweatshirt", icon: "fa-solid fa-shirt" },
      { name: "Track Pants", query: "Track Pants", icon: "fa-solid fa-person-running" },
      { name: "Caps", query: "Cap", icon: "fa-solid fa-hat-cowboy" },
      { name: "Track Suits", query: "Track Suits", icon: "fa-solid fa-person-running" },
      { name: "Shorts", query: "Shorts", icon: "fa-solid fa-person-walking" },
      { name: "Socks", query: "Socks", icon: "fa-solid fa-socks" },
      { name: "Formal Shirts", query: "Formal Shirts", icon: "fa-solid fa-shirt" },
      { name: "Blazers", query: "Blazers", icon: "fa-solid fa-user-tie" },
      { name: "Neck Ties", query: "Neck Ties", icon: "fa-brands fa-black-tie" },
      { name: "Casual Shirts", query: "Casual Shirts", icon: "fa-solid fa-shirt" },
      { name: "Jeans", query: "Jeans", icon: "fa-solid fa-user" },
      { name: "Sunglasses", query: "Sunglasses", icon: "fa-solid fa-glasses" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80",
    leadTime: "Embroidery & Screen Print",
  },
  {
    id: "electrical-gadgets",
    name: "Electrical Gadgets",
    icon: "fa-solid fa-bolt-lightning",
    badge: "Tech Gifts",
    description: "Fast-charging power banks, wireless Bluetooth speakers, smart fitness wearables, and noise-cancelling headphones.",
    subcategories: [
      { name: "Bluetooth Speakers", query: "Bluetooth Speakers", icon: "fa-solid fa-volume-high" },
      { name: "Smart watches", query: "Smart watch", icon: "fa-solid fa-stopwatch" },
      { name: "Headphone/Headset", query: "Headphone Headset", icon: "fa-solid fa-headphones" },
      { name: "Power Banks", query: "Power Bank", icon: "fa-solid fa-battery-full" },
      { name: "Chargers & Cables", query: "Chargers & Cables", icon: "fa-solid fa-plug" },
      { name: "Cleaning Kits", query: "Cleaning Kits", icon: "fa-solid fa-broom" },
      { name: "Humidifiers", query: "Humidifiers", icon: "fa-solid fa-droplet" },
      { name: "Digital Clocks", query: "Digital Clocks", icon: "fa-regular fa-clock" },
      { name: "Earbuds", query: "Earbuds", icon: "fa-solid fa-ear-listen" },
      { name: "Neckbands", query: "Neckbands", icon: "fa-solid fa-music" },
      { name: "Soundbars", query: "Soundbars", icon: "fa-solid fa-sliders" },
      { name: "Party Speakers", query: "Party Speakers", icon: "fa-solid fa-champagne-glasses" },
      { name: "Smart Rings & Trackers", query: "Smart Rings & Trackers", icon: "fa-solid fa-ring" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    leadTime: "1-Year Brand Warranty",
  },
  {
    id: "home-applications",
    name: "Home Applications",
    icon: "fa-solid fa-house-chimney",
    badge: "Lifestyle",
    description: "Insulated stainless steel lunch boxes, elegant dinnerware sets, silent designer wall clocks, and modern kitchenware.",
    subcategories: [
      { name: "Lunch Box", query: "Lunch Box", icon: "fa-solid fa-box" },
      { name: "Dinner set", query: "Dinner set", icon: "fa-solid fa-utensils" },
      { name: "Wall Clocks", query: "Wall Clocks", icon: "fa-regular fa-clock" },
      { name: "Kitchen Products", query: "Kitchen Products", icon: "fa-solid fa-kitchen-set" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=600&auto=format&fit=crop&q=80",
    leadTime: "Gift Box Packaging",
  },
  {
    id: "office-utilities",
    name: "Office Utilities",
    icon: "fa-solid fa-desktop",
    badge: "Workplace",
    description: "Multifunctional desk organizers, sticky note pads, non-slip mouse pads, perpetual desk calendars, and luxury tabletop items.",
    subcategories: [
      { name: "Stationaries", query: "Stationary Items", icon: "fa-solid fa-paperclip" },
      { name: "Stick notes", query: "Sticky Notes", icon: "fa-regular fa-note-sticky" },
      { name: "Mouse pads", query: "Mouse pad", icon: "fa-solid fa-computer-mouse" },
      { name: "Desk Calendars", query: "Desk Calendar", icon: "fa-regular fa-calendar" },
      { name: "Table Top", query: "Table Top Organizer", icon: "fa-solid fa-table-cells-large" },
    ],
    highlightImg: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&auto=format&fit=crop&q=80",
    leadTime: "Desk-Ready Bundles",
  },
  {
    id: "gift-sets",
    name: "Gift Sets",
    icon: "fa-solid fa-gift",
    badge: "New",
    description: "Boxed gift sets combining diaries, pens, bottles, keychains, card holders and gadgets.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-124.webp",
    subcategories: [
      {
        name: "2 in 1 Gift Sets",
        query: "2 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "3 in 1 Gift Sets",
        query: "3 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "4 in 1 Gift Sets",
        query: "4 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "5 in 1 Gift Sets",
        query: "5 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "6 in 1 Gift Sets",
        query: "6 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "7 in 1 Gift Sets",
        query: "7 in 1 Gift Sets",
        icon: "fa-solid fa-gift"
      },
      {
        name: "Tech Gift Sets",
        query: "Tech Gift Sets",
        icon: "fa-solid fa-microchip"
      }
    ]
  },
  {
    id: "business-card-holders",
    name: "Business Card Holders",
    icon: "fa-solid fa-address-card",
    badge: "New",
    description: "PU leather business card holders with metal plates and edges.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-166.webp",
    subcategories: [
      {
        name: "PU Leather",
        query: "PU Leather",
        icon: "fa-solid fa-address-card"
      }
    ]
  },
  {
    id: "paper-weights",
    name: "Paper Weights",
    icon: "fa-solid fa-weight-hanging",
    badge: "New",
    description: "Metal paper weights for desks, in bar and round shapes.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-210.webp",
    subcategories: [
      {
        name: "Metal",
        query: "Metal",
        icon: "fa-solid fa-weight-hanging"
      }
    ]
  },
  {
    id: "mobile-stands",
    name: "Mobile Stands",
    icon: "fa-solid fa-mobile-screen",
    badge: "New",
    description: "Desk mobile stands, rotating and foldable holders, magnetic mounts and pop sockets.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-213.webp",
    subcategories: [
      {
        name: "Metal",
        query: "Metal",
        icon: "fa-solid fa-mobile-screen"
      },
      {
        name: "Stainless Steel",
        query: "Stainless Steel",
        icon: "fa-solid fa-shield"
      },
      {
        name: "Wooden",
        query: "Wooden",
        icon: "fa-solid fa-tree"
      },
      {
        name: "Plastic",
        query: "Plastic",
        icon: "fa-solid fa-cube"
      },
      {
        name: "Magnetic Holders",
        query: "Magnetic Holders",
        icon: "fa-solid fa-magnet"
      },
      {
        name: "Pop Sockets",
        query: "Pop Sockets",
        icon: "fa-solid fa-circle-dot"
      }
    ]
  },
  {
    id: "laptop-stands",
    name: "Laptop Stands",
    icon: "fa-solid fa-laptop",
    badge: "New",
    description: "Foldable aluminium and metal laptop stands.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-233.webp",
    subcategories: [
      {
        name: "Aluminium",
        query: "Aluminium",
        icon: "fa-solid fa-laptop"
      },
      {
        name: "Metal",
        query: "Metal",
        icon: "fa-solid fa-wrench"
      }
    ]
  },
  {
    id: "usb-pendrives",
    name: "USB Pendrives",
    icon: "fa-brands fa-usb",
    badge: "New",
    description: "32GB pendrives in swivel, card, key, pen and wooden styles.",
    leadTime: "Logo Branding Available",
    highlightImg: "/catalog/jay-ambe/ja-255.webp",
    subcategories: [
      {
        name: "Metal",
        query: "Metal",
        icon: "fa-solid fa-wrench"
      },
      {
        name: "Plastic",
        query: "Plastic",
        icon: "fa-solid fa-cube"
      },
      {
        name: "Wooden",
        query: "Wooden",
        icon: "fa-solid fa-tree"
      }
    ]
  },
  {
    id: "sports-gifts",
    name: "Sports Gifts",
    icon: "fa-solid fa-baseball-bat-ball",
    badge: "New",
    description: "Miniature bats, balls and sports keepsakes for fans and teams.",
    leadTime: "Bulk Orders Welcome",
    highlightImg: "/catalog/puma/puma-05398501.webp",
    brandingPromo: {
      title: "Sports Gifts for Teams and Events",
      text: "Share your quantity and our team will confirm availability and pricing.",
      buttonText: "Get Bulk Quotation"
    },
    subcategories: [
      {
        name: "Cricket",
        query: "Cricket",
        icon: "fa-solid fa-baseball-bat-ball"
      },
      { name: "Football", query: "Football", icon: "fa-regular fa-futbol" },
      { name: "Wrist Bands", query: "Wrist Bands", icon: "fa-solid fa-ring" },
    ]
  },
  {
    id: "footwear",
    name: "Footwear",
    icon: "fa-solid fa-shoe-prints",
    badge: "New",
    description: "Sports and casual shoes for teams, events and employee gifts.",
    leadTime: "Sizes on Request",
    highlightImg: "/catalog/adidas/adi-ig9031.webp",
    brandingPromo: {
      title: "Footwear for Teams and Events",
      text: "Share your sizes and quantity and our team will confirm availability and pricing.",
      buttonText: "Get Bulk Quotation"
    },
    subcategories: [
      {
        name: "Sports Shoes",
        query: "Sports Shoes",
        icon: "fa-solid fa-person-running"
      },
      {
        name: "Casual Shoes",
        query: "Casual Shoes",
        icon: "fa-solid fa-shoe-prints"
      }
    ]
  },
];

export const BRANDED_GIFTING = [
  { name: "Adidas", category: "Apparel & Sport", tag: "Global" },
  { name: "Reebok", category: "Apparel & Fitness", tag: "Sport" },
  { name: "Puma", category: "Sportswear", tag: "Top Rated" },
  { name: "Marks & Spencer’s", category: "Luxury Apparel & Gifts", tag: "Luxury" },
  { name: "U S Polo", category: "Premium Polos & Bags", tag: "Trending" },
  { name: "Rare Rabbit", category: "Designer Apparel", tag: "Exclusive" },
  { name: "Jack & Jones", category: "Casual & Smart Wear", tag: "Youth" },
  { name: "Scott", category: "Eyewear & Sport", tag: "Outdoor" },
  { name: "American Tourist", category: "Luggage & Backpacks", tag: "Travel" },
  { name: "VIP", category: "Travel & Luggage", tag: "Legacy" },
  { name: "Sky Bags", category: "Luggage & Daypacks", tag: "Bestseller" },
  { name: "Swiss Military", category: "Executive Tech & Gear", tag: "Corporate" },
  { name: "Safari Bags", category: "Travel Bags & Trolleys", tag: "Durable" },
  { name: "Borosil", category: "Glassware & Kitchen", tag: "Premium Glass" },
  { name: "Milton", category: "Insulated Bottles & Flasks", tag: "Household" },
  { name: "Cello", category: "Drinkware & Containers", tag: "Trusted" },
  { name: "Portronics", category: "Smart Audio & Gadgets", tag: "Gadgets" },
  { name: "Zebronics", category: "Speakers & Electronics", tag: "Value" },
  { name: "JBL", category: "Pro Audio & Speakers", tag: "Signature Sound" },
  { name: "boat", category: "Earwear & Speakers", tag: "Top Bestseller" },
  { name: "Noise", category: "Smart Watches & Audio", tag: "Wearables" },
  { name: "Wildcraft", category: "Outdoor Packs & Jackets", tag: "Adventure" },
  { name: "Cross", category: "Luxury Pens & Leather", tag: "Heritage" },
];

export const FESTIVE_GIFTS = [
  {
    id: "diwali-gifting",
    title: "Diwali Gifting",
    subtitle: "Festival of Lights & Prosperity",
    description: "Artisanal dry fruit hampers, handcrafted brass and silver diyas, luxury confectionery, and custom-branded corporate hampers.",
    icon: "fa-solid fa-sun",
    badge: "Festive Star",
    items: ["Gourmet Dry Fruit Boxes", "Silver Coins & Idols", "Artisanal Brass Diyas", "Scented Soy Candles", "Custom Sweet Hampers"],
    link: "/products?search=Diwali",
  },
  {
    id: "new-year-gifting",
    title: "New Year Gifting",
    subtitle: "Welcome Success & Fresh Milestones",
    description: "Premium executive yearly planners, desk calendars, smart desk organizers, wireless charging mats, and motivational gift sets.",
    icon: "fa-solid fa-sparkles",
    badge: "Executive",
    items: ["Yearly Planners 2026", "Perpetual Wooden Calendars", "Smart Tech Hamper Sets", "Executive Pen & Diary Combos", "Motivational Desk Blocks"],
    link: "/products?search=New+Year",
  },
  {
    id: "all-festival-occasion",
    title: "All Festival & Occasion Gifting",
    subtitle: "Year-Round Celebrations & Milestones",
    description: "Tailored gift collections for Holi, Eid, Christmas, Founders' Day, Women's Day, and Annual Corporate Day.",
    icon: "fa-solid fa-gift",
    badge: "Year-Round",
    items: ["Holi Organic Color Sets", "Christmas Plum Cake Hampers", "Eid Celebration Boxes", "Women's Day Special Kits", "Milestone Trophy & Awards"],
    link: "/products?search=Festival",
  },
];

export const CONTACT_INFO = {
  companyName: "Gifting Wellness",
  founder: "Ravi Kinnera",
  foundedYear: "2019",
  tagline: "Corporate Gifting Solutions. Thoughtfully Chosen. Meaningfully Delivered.",
  phonePrimary: "+91 98765 43210",
  phoneSecondary: "+91 40 2345 6789",
  whatsapp: "+91 98765 43210",
  emailGeneral: "contact@giftingwellness.com",
  emailBulk: "bulkorders@giftingwellness.com",
  addressLine1: "Gifting Wellness Corporate Office",
  addressLine2: "HITEC City, Madhapur",
  city: "Hyderabad, Telangana - 500081, India",
  workingHours: "Monday – Saturday: 9:30 AM – 7:00 PM IST",
  turnaroundNote: "Pan-India express delivery with GST tax invoices provided on all bulk corporate dispatches.",
};

export const CATALOGUES_LIST = [
  {
    id: "corp-master-2026",
    title: "Corporate Gifting Master Catalogue 2026",
    subtitle: "Over 450+ Curated Executive & Tech Items",
    size: "14.2 MB",
    pages: "92 Pages",
    icon: "fa-solid fa-file-pdf",
    color: "#b65c45",
  },
  {
    id: "festive-hampers-2026",
    title: "Diwali & Festive Luxury Hampers Guide",
    subtitle: "Artisanal Confectionery, Brassware & Dry Fruits",
    size: "9.8 MB",
    pages: "48 Pages",
    icon: "fa-solid fa-file-pdf",
    color: "#d97706",
  },
  {
    id: "branded-tech-2026",
    title: "Branded Gadgets & Smart Electronics",
    subtitle: "JBL, boAt, Noise, Portronics & Power Banks",
    size: "8.1 MB",
    pages: "36 Pages",
    icon: "fa-solid fa-file-pdf",
    color: "#2563eb",
  },
  {
    id: "eco-green-2026",
    title: "Eco-Friendly & Sustainable Gifts Collection",
    subtitle: "Bamboo, Jute, Cork & Recycled Stationery",
    size: "6.5 MB",
    pages: "28 Pages",
    icon: "fa-solid fa-file-pdf",
    color: "#059669",
  },
];
