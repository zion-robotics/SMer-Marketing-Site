/**
 * The SMer Space: Rate Card data.
 *
 * Source of truth: "Rate Card.pdf". Names, descriptions, teams, platforms,
 * inclusions and Naira prices are transcribed exactly as printed.
 *
 * `ngn` is the authoritative base price (whole Naira, per month).
 * USD / EUR are never stored here; they are calculated at runtime.
 *
 * Inside text, {{ngn:1500000}} marks a price reference that is displayed in
 * the visitor's selected currency (e.g. "Everything in the ₦1.5M package").
 *
 * Included items: `b: true` = shown in bold, as in the PDF.
 */

export const SECTION_HEADINGS = {
  platform: {
    title: 'The Platform',
    // The PDF crops the last letters ("managemer"); completed here.
    subtitle: 'Professional SMMs matched with brands that need consistent management',
  },
  agency: {
    title: 'Agency Packages',
    // The PDF crops the last letters ("suppoi"); completed here.
    subtitle: 'Multidisciplinary teams built for deeper creative, strategy and growth support',
  },
};

const SMM = '1 Professional Social Media Manager';
const GD = '1 Professional Graphic Designer';
const VE = '1 Professional Video Editor';
const CC = '1 Professional Content Creator';
const VG = '1 Professional Videographer';

const AGENCY_CORE_INCLUDED = [
  { t: 'Monthly content calendar' },
  { t: 'Caption writing for all planned posts' },
  { t: 'Hashtag strategy' },
  { t: 'Advanced content creation' },
];

const AGENCY_TAIL_24H = [
  { t: 'Content refinement' },
  { t: 'Brand tone and messaging alignment' },
  { t: 'Content strategy document preparation' },
  { t: 'Target audience profile' },
  { t: 'Brand strategy document preparation' },
  { t: 'Monthly strategy review' },
  { t: 'Performance analytics and growth insights' },
  { t: 'Paid optimization' },
  { t: 'Brand onboarding session' },
  { t: '2 rounds of revision per post' },
];

const BRAND_AUTHORITY_SHOOT_INCLUDED = [
  { t: '4 posts/week (16 monthly)', b: true },
  { t: '4 stories/week', b: true },
  { t: '4 talking-head videos/month', b: true },
  { t: '1 dedicated professional content shoot per month', b: true },
  { t: 'Videographer comes on-site once every month for the content shoot' },
  ...AGENCY_CORE_INCLUDED,
  { t: 'Professional graphic and video content' },
  { t: 'On-camera/talking-head content production' },
  ...AGENCY_TAIL_24H,
  { t: 'Comments & DMs within 12h' },
];

export const PACKAGES = {
  'starter-boost': {
    name: 'Starter Boost',
    ngn: 100000,
    description: 'For startups, creators, and growing brands ready for consistent social media management.',
    teamLabel: 'Dedicated Professional',
    team: [SMM],
    platforms: '1 platform of choice',
    included: [
      { t: '3 posts/week (12 monthly)', b: true },
      { t: '3 stories/week', b: true },
      { t: 'Monthly content calendar' },
      { t: 'Caption writing for all planned posts' },
      { t: 'Hashtag strategy' },
      { t: 'Content direction' },
      { t: 'Paid optimization' },
      { t: 'Brand onboarding session' },
      { t: '2 rounds of revision per post' },
      { t: 'Comments & DMs within 24h' },
      { t: 'Monthly performance summary' },
    ],
  },

  'consistency-plus': {
    name: 'Consistency Plus',
    ngn: 150000,
    description: 'For growing brands that want consistent management across two platforms.',
    teamLabel: 'Dedicated Professional',
    team: [SMM],
    platforms: '2 platforms of choice',
    included: [
      { t: '3 posts/week (12 monthly)', b: true },
      { t: '3 stories/week', b: true },
      { t: 'Monthly content calendar' },
      { t: 'Caption writing for all planned posts' },
      { t: 'Hashtag strategy' },
      { t: 'Content direction & refinement' },
      { t: 'Paid optimization' },
      { t: 'Brand onboarding session' },
      { t: '2 rounds of revision per post' },
      { t: 'Comments & DMs within 24h' },
      { t: 'Monthly performance review & improvement insights' },
    ],
  },

  'brand-lift': {
    name: 'Brand Lift',
    ngn: 250000,
    description: 'For brands ready to move from consistent management to strategic brand growth.',
    teamLabel: 'Dedicated Professional',
    team: [SMM],
    platforms: '2 platforms of choice',
    included: [
      { t: '4 posts/week (16 monthly)', b: true },
      { t: '4 stories/week', b: true },
      { t: 'Monthly content calendar' },
      { t: 'Caption writing for all planned posts' },
      { t: 'Hashtag strategy' },
      { t: 'Advanced content creation' },
      { t: 'Content refinement & quality control' },
      { t: 'Brand strategy document preparation' },
      { t: 'Content strategy document preparation' },
      { t: 'Target audience profile & audience insights' },
      { t: 'Brand tone & messaging alignment' },
      { t: 'Monthly strategy review session' },
      { t: 'Performance analytics & growth insights' },
      { t: 'Content performance recommendations' },
      { t: 'Paid optimization' },
      { t: 'Brand onboarding session' },
      { t: '2 rounds of revision per post' },
      { t: 'Comments & DMs within 12h' },
    ],
  },

  'content-flow': {
    name: 'Content Flow',
    ngn: 300000,
    description: 'For brands ready to move from individual management to dedicated agency support.',
    teamLabel: 'Creative Team',
    team: [SMM, GD],
    platforms: '1 platform of choice',
    included: [
      { t: '3 posts/week (12 monthly)', b: true },
      { t: '3 stories/week', b: true },
      ...AGENCY_CORE_INCLUDED,
      ...AGENCY_TAIL_24H,
      { t: 'Comments & DMs within 24h' },
    ],
  },

  'visual-growth': {
    name: 'Visual Growth',
    ngn: 400000,
    description: 'For brands ready to expand their managed presence across two social platforms.',
    teamLabel: 'Creative Team',
    team: [SMM, GD],
    platforms: '2 platforms of choice',
    included: [
      { t: '3 posts/week (12 monthly)', b: true },
      { t: '3 stories/week', b: true },
      ...AGENCY_CORE_INCLUDED,
      ...AGENCY_TAIL_24H,
      { t: 'Comments & DMs within 24h' },
    ],
  },

  'strategic-presence': {
    name: 'Strategic Presence',
    ngn: 600000,
    description: 'For brands that need a stronger creative team combining social media, graphic and video production.',
    teamLabel: 'Creative Team',
    team: [SMM, GD, VE],
    platforms: '2 platforms of choice',
    included: [
      { t: '3 posts/week (12 monthly)', b: true },
      { t: '3 stories/week', b: true },
      ...AGENCY_CORE_INCLUDED,
      { t: 'Professional graphic and video content' },
      ...AGENCY_TAIL_24H,
      { t: 'Comments & DMs within 24h' },
    ],
  },

  'brand-authority-700k': {
    name: 'Brand Authority',
    ngn: 700000,
    description: 'For brands ready to combine professional social media management, creative production, and consistent on-camera content.',
    teamLabel: 'Creative Team',
    team: [SMM, GD, VE, CC, '1 Content Strategist', '1 Web Designer'],
    platforms: '2 platforms of choice',
    included: [
      { t: '4 posts/week (16 monthly)', b: true },
      { t: '4 stories/week', b: true },
      { t: '4 talking-head videos/month', b: true },
      ...AGENCY_CORE_INCLUDED,
      { t: 'Professional graphic and video content' },
      { t: 'On-camera/talking-head content production' },
      ...AGENCY_TAIL_24H,
      { t: 'Comments & DMs within 24h' },
    ],
  },

  'brand-authority-1m': {
    name: 'Brand Authority',
    ngn: 1000000,
    description: 'For established brands ready for consistent social media management, creative production, on-camera content, and professional monthly content production.',
    teamLabel: 'Creative Team',
    team: [SMM, GD, VE, CC, VG, '1 Content Strategist', '1 Web Designer', '1 Web Developer', '1 Ad Specialist', '1 UI/UX Designer'],
    platforms: '2 platforms of choice',
    included: BRAND_AUTHORITY_SHOOT_INCLUDED,
  },

  'brand-authority-1-5m': {
    name: 'Brand Authority',
    ngn: 1500000,
    description: 'For established brands ready for a full creative and social media management system across three platforms.',
    teamLabel: 'Creative Team',
    team: [SMM, GD, VE, CC, VG, '1 Content Strategist', '1 Web Designer', '1 Web Developer', '1 Ad Specialist', '1 UI/UX Designer', '1 AI Video Editor'],
    platforms: '3 platforms of choice',
    included: BRAND_AUTHORITY_SHOOT_INCLUDED,
  },

  'authority-builder': {
    name: 'Authority Builder',
    ngn: 2000000,
    description: 'For brands ready for an expanded creative, marketing and social media system across three platforms and YouTube.',
    teamLabel: 'Creative & Growth Team',
    team: ['Everything in the {{ngn:1500000}} package', '1 Marketing Strategist', '1 Marketing Specialist'],
    platforms: '3 platforms of choice + YouTube',
    included: [
      { t: 'Everything included in the {{ngn:1500000}} package', b: true },
      { t: 'Marketing strategy support' },
      { t: 'Marketing planning and execution support' },
      { t: 'Marketing specialist support' },
      { t: 'Cross-platform content adaptation' },
      { t: 'YouTube content management' },
      { t: 'Monthly content calendar' },
      { t: 'Caption writing' },
      { t: 'Hashtag strategy' },
      { t: 'Advanced content creation' },
      { t: 'Performance analytics and growth insights' },
      { t: 'Paid optimization' },
      { t: 'Brand strategy and content strategy' },
      { t: 'Monthly strategy review' },
      { t: '2 rounds of revision per post' },
      { t: 'Comments & DMs within 12h' },
    ],
  },

  'market-dominance': {
    name: 'Market Dominance',
    ngn: 3000000,
    description: 'For brands seeking a full-scale creative, marketing and digital team with high-volume content across multiple channels.',
    teamLabel: 'Full-Scale Team',
    team: ['Everything in the {{ngn:2000000}} package', 'Full multidisciplinary creative, marketing and digital support'],
    platforms: '3 platforms of choice + YouTube',
    included: [
      { t: '5 posts/week', b: true },
      { t: '5 stories/week', b: true },
      { t: '4 talking-head videos/month', b: true },
      { t: '1 dedicated professional content shoot per month', b: true },
      { t: 'Videographer comes on-site once every month for the content shoot' },
      { t: 'AI-assisted video production' },
      { t: 'Everything included in the {{ngn:2000000}} package', b: true },
      { t: 'Cross-platform content adaptation' },
      { t: 'YouTube content management' },
      { t: 'Advanced marketing support' },
      { t: 'Performance analytics and growth insights' },
      { t: 'Paid optimization' },
      { t: 'Monthly strategy review' },
      { t: 'Brand and content strategy' },
      { t: '2 rounds of revision per post' },
      { t: 'Comments & DMs within 12h' },
    ],
  },
};

/**
 * Page order, backgrounds and layouts mirror the PDF pages 2–9.
 * `decor` lists the 3D artwork cropped from that PDF page.
 */
export const PAGES = [
  { id: 'platform',       theme: 'white',  heading: 'platform', layout: 'pair', packages: ['starter-boost', 'consistency-plus'], decor: ['p02-pillow'] },
  { id: 'platform-lift',  theme: 'white',  heading: 'platform', layout: 'wide', packages: ['brand-lift'],                         decor: ['p03-pillow'] },
  { id: 'agency',         theme: 'black',  heading: 'agency',   layout: 'pair', packages: ['content-flow', 'visual-growth'],      decor: ['p04-flower'] },
  { id: 'agency-600k',    theme: 'black',  heading: 'agency',   layout: 'wide', packages: ['strategic-presence'],                 decor: ['p05-joystick'] },
  { id: 'agency-700k',    theme: 'yellow', heading: 'agency',   layout: 'wide', packages: ['brand-authority-700k'],               decor: ['p06-rocket'] },
  { id: 'agency-1m',      theme: 'yellow', heading: 'agency',   layout: 'wide', packages: ['brand-authority-1m'],                 decor: ['p07-robot', 'p07-folder'] },
  { id: 'agency-1-5m',    theme: 'yellow', heading: 'agency',   layout: 'wide', packages: ['brand-authority-1-5m'],               decor: ['p08-side', 'p08-pillow'] },
  { id: 'agency-top',     theme: 'white',  heading: 'agency',   layout: 'pair', packages: ['authority-builder', 'market-dominance'], decor: ['p09-folder'] },
];

/**
 * Where each decoration is anchored:
 *  card    → positioned against the package card (overlaps its edge as in the PDF)
 *  page    → positioned inside the centred page area
 *  edge    → positioned against the full-width section edge
 */
export const DECOR = {
  'p02-pillow':   { anchor: 'card' },
  'p03-pillow':   { anchor: 'card' },
  'p04-flower':   { anchor: 'page' },
  'p05-joystick': { anchor: 'card' },
  'p06-rocket':   { anchor: 'card' },
  'p07-robot':    { anchor: 'page' },
  'p07-folder':   { anchor: 'card' },
  'p08-side':     { anchor: 'card' },
  'p08-pillow':   { anchor: 'card' },
  'p09-folder':   { anchor: 'card' },
};
