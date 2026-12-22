/* Business details and integrations. Everything here is public: never put private keys in this file. */
const CONFIG = {
  phone: '(508) 335-5144',
  email: 'pinklizardservices@gmail.com',
  serviceArea: 'Southborough · Northborough · Hopkinton · Framingham',

  // Estimate requests are emailed by Web3Forms. This key can only send to the inbox it was created for.
  web3formsKey: 'def17d1e-a728-4c08-9f2d-20dbba072cb8',

  // Google tag. Nothing loads from Google until an ID is added here. See README.
  ga4Id: '',                 // looks like G-XXXXXXXXXX
  googleAdsId: '',           // looks like AW-XXXXXXXXX
  adsConversions: {          // event name -> conversion label from Google Ads
    // estimate_submitted: 'label',
    // phone_clicked: 'label'
  },

  // Genuine photos only. The layout adapts when these are filled in.
  teamPhoto: null,           // { src: 'images/team/crew.webp', alt: '...', width: 1200, height: 1500 }
  ownerPhoto: null           // { src: 'images/team/jake.webp', alt: 'Jake, founder of Pink Lizard' }
};

const SERVICES = [
  { id: 'house',    name: 'House Washing',          category: 'House Washing' },
  { id: 'roof',     name: 'Roof Soft Washing',      category: 'Roof Soft Washing' },
  { id: 'driveway', name: 'Driveways & Concrete',   category: 'Driveways & Concrete' },
  { id: 'deck',     name: 'Decks & Patios',         category: 'Decks & Patios' },
  { id: 'fence',    name: 'Fence Cleaning',         category: 'Fences' },
  { id: 'gutter',   name: 'Gutter Brightening',     category: 'Gutter Brightening' },
  { id: 'window',   name: 'Window Cleaning',        category: 'Window Cleaning' }
];
