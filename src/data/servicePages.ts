import type { SiteContent } from "@/lib/admin-content";

type Tier = SiteContent["pricingTiers"][number];

export type ServiceBlock = {
  heading: string;
  paragraphs?: string[];
  list?: string[];
  points?: { title: string; text: string }[];
  /** Pricing tiers to show as rows under the block. */
  tiers?: Tier[];
  directions?: boolean;
};

export type ServicePageData = {
  path: string;
  title: string;
  description: string;
  serviceType: string;
  h1: string;
  intro: string;
  image: { src: string; alt: string; width: number; height: number };
  blocks: ServiceBlock[];
  faqs: { question: string; answer: string }[];
  links: { label: string; to: string }[];
};

export type ServicePageKey = "kickboxing" | "privateGym" | "greenpoint" | "eastWilliamsburg" | "brooklyn";

// Prices come from the Studio's pricing tiers so these pages never go stale.
const inPerson = (site: SiteContent) => site.pricingTiers.filter((tier) => tier.id !== "virtual" && tier.price > 0);
const tierById = (site: SiteContent, id: string) => site.pricingTiers.find((tier) => tier.id === id && tier.price > 0);
const length = (tier: Tier) => (tier.duration === "1 hour" ? "60 minutes" : tier.duration || "60 minutes");
function priceRange(site: SiteContent) {
  const prices = inPerson(site).map((tier) => tier.price);
  if (!prices.length) return "";
  const low = Math.min(...prices), high = Math.max(...prices);
  return low === high ? `$${low}` : `$${low} to $${high}`;
}
const PRICING_LINK = "Current prices are on our pricing page.";

const WALK = "About a 6-minute walk from Graham Av on the L and about 10 minutes from Lorimer St.";
const BRING = [
  "We train without shoes, and towels are provided",
  "Bring a water bottle. There's a fountain, and drinks are for sale",
  "Private bathroom for changing and cubbies for your things (no shower)",
];

const pages: Record<ServicePageKey, (site: SiteContent) => ServicePageData> = {
  kickboxing: (site) => {
    const izzy = tierById(site, "izzy");
    return {
      path: "/kickboxing-williamsburg",
      title: "1-on-1 Kickboxing in Williamsburg, Brooklyn | The Workout Plant",
      description: "Private 1-on-1 kickboxing training at 139 Frost St, Williamsburg. Learn to punch and kick on pads and the heavy bag with Head Coach Izzy. Beginners welcome.",
      serviceType: "Kickboxing training",
      h1: "1-on-1 Kickboxing Training in Williamsburg",
      intro: "Learn to punch, kick, knee and block with a coach holding the pads and nobody else on the floor. Kickboxing is Head Coach Izzy Jacobus's specialty, and it's part of his 60-minute private sessions alongside strength training.",
      image: { src: "/images/service-kickboxing.webp", alt: "A client kicks the heavy bag while Coach Izzy steadies it at The Workout Plant", width: 960, height: 720 },
      blocks: [
        {
          heading: "What a session looks like",
          paragraphs: [
            "Every session is one-on-one and lasts 60 minutes. Izzy's sessions combine strength training with kickboxing, so you lift and hit pads in the same hour.",
            "On the kickboxing side you work on stance, guard, straight punches, hooks, uppercuts and kicks, on the mitts and on the heavy bag. Izzy calls combinations by number (1 is a jab, 2 is a cross), which makes them quick to learn and easy to build on.",
            "How much of the hour goes to kickboxing depends on your goals. Tell Izzy what you want more of.",
          ],
        },
        {
          heading: "Why we teach kickboxing",
          points: [
            { title: "Athleticism", text: "Learning to kick, punch, knee and block builds flexibility, coordination, balance, cardio and core strength." },
            { title: "Stress relief", text: "Turning your whole body into a strike and hearing it land on the pad is a good way to end a workday. Clients who didn't expect to care about the kickboxing often end up calling it their favorite part." },
            { title: "Self-defense", text: "You learn one solid defensive technique and how to put your full bodyweight behind one accurate strike. A couple of techniques you can do without thinking are worth more than dozens you can't." },
          ],
        },
        {
          heading: "If you've never thrown a punch",
          paragraphs: [
            "You start with the basics: how to stand, how to keep your guard up, and how to get power from your hips and shoulders instead of your arms. Izzy's aim is that you learn enough to walk into any boxing or kickboxing class and keep up.",
          ],
          list: BRING,
        },
        ...(izzy ? [{ heading: "Price", paragraphs: ["Kickboxing is taught in sessions with Head Coach Izzy. No contracts."], tiers: [izzy] }] : []),
      ],
      faqs: [
        { question: "Do I need any kickboxing experience?", answer: "No. You start with stance, guard and basic punches, and build from there at your own pace." },
        { question: "Is this a kickboxing class?", answer: "No. It's private, one-on-one training. You and your coach have the floor for the full 60 minutes." },
        { question: "Is the whole session kickboxing?", answer: "Usually not. Izzy's sessions combine strength training and kickboxing. If you want more time on the pads, say so and the session is planned around it." },
        { question: "How much does 1-on-1 kickboxing cost?", answer: izzy ? `Sessions with Head Coach Izzy are $${izzy.price} for ${length(izzy)}. There are no contracts.` : PRICING_LINK },
        { question: "What should I wear?", answer: "Comfortable workout clothes. We train without shoes in the studio and towels are provided. Bring a water bottle." },
      ],
      links: [
        { label: "Kickboxing for beginners: your first session", to: "/post/kickboxing-for-beginners-first-session" },
        { label: "3 big reasons to learn kickboxing", to: "/post/3-big-reasons-to-learn-kickboxing" },
        { label: "Meet Coach Izzy", to: "/trainers" },
        { label: "Our private gym", to: "/private-gym-williamsburg" },
        { label: "All prices", to: "/pricing" },
      ],
    };
  },

  privateGym: (site) => ({
    path: "/private-gym-williamsburg",
    title: "Private Gym in Williamsburg, Brooklyn | The Workout Plant",
    description: "A private training gym at 139 Frost St, Williamsburg. The floor is reserved for one client and their trainer per session. No crowds, no waiting for equipment.",
    serviceType: "Private gym personal training",
    h1: "Private Gym in Williamsburg, One Client at a Time",
    intro: "The training floor at 139 Frost St is reserved for one client at a time. You get your own coach for 60 minutes, and nobody is waiting for your bench.",
    image: { src: "/images/service-private-gym.webp", alt: "The empty training floor at The Workout Plant: benches, dumbbell racks and a barbell", width: 960, height: 720 },
    blocks: [
      {
        heading: "What private means here",
        paragraphs: [
          "A session is you and your trainer on the floor. You don't share equipment or wait for a rack, and there's no audience while you learn a new lift.",
          "Every visit is a one-on-one session with a trainer, booked in advance. That's how the floor stays free for the person training.",
        ],
      },
      {
        heading: "What's on the floor",
        paragraphs: ["The studio is set up for strength training first, with room for kickboxing and mat work."],
        list: [
          "Dumbbell racks and adjustable benches",
          "Barbells and plates",
          "A leg press",
          "Resistance bands",
          "A heavy bag and pads for kickboxing",
          "Mats for Pilates and mobility work",
        ],
      },
      { heading: "Good to know before you come", list: BRING },
      { heading: "Trainers and prices", paragraphs: ["Pick the coach and price that fit you. Sessions are 60 minutes, with no contracts."], tiers: inPerson(site) },
      { heading: "Getting here", paragraphs: [`139 Frost St, Brooklyn, NY 11211. ${WALK}`], directions: true },
    ],
    faqs: [
      { question: "Is the gym really private?", answer: "Yes. The training floor is reserved for one client at a time, so it's you and your trainer for the full 60 minutes." },
      { question: "Can I use the gym without a trainer?", answer: "Our sessions are all one-on-one with a trainer. If you're looking for something different, call or text (917) 992-2395 and ask." },
      { question: "Is there a membership or a contract?", answer: `No contracts. ${priceRange(site) ? `In-person sessions cost ${priceRange(site)} depending on the trainer.` : PRICING_LINK}` },
      { question: "Is there a shower or locker room?", answer: "There's a private bathroom for changing and cubbies for your things. There's no shower." },
      { question: "How do I get started?", answer: "Book a session online, or request a free consultation and Coach Izzy will reply personally." },
    ],
    links: [
      { label: "Personal trainer vs. gym membership", to: "/post/personal-trainer-vs-gym-membership" },
      { label: "Gyms in Williamsburg: which type fits you", to: "/post/gyms-in-williamsburg-brooklyn" },
      { label: "Studio photos", to: "/photos" },
      { label: "Meet the trainers", to: "/trainers" },
      { label: "1-on-1 kickboxing", to: "/kickboxing-williamsburg" },
      { label: "Client reviews", to: "/reviews" },
    ],
  }),

  greenpoint: (site) => {
    const virtual = tierById(site, "virtual");
    return {
      path: "/personal-training-greenpoint",
      title: "Personal Trainer near Greenpoint, Brooklyn | The Workout Plant",
      description: "Private 1-on-1 personal training near Greenpoint at 139 Frost St, about a 10-minute walk from McCarren Park. Strength training and nutrition coaching.",
      serviceType: "Personal training",
      h1: "Personal Training near Greenpoint, Brooklyn",
      intro: "The Workout Plant is a private 1-on-1 training studio at 139 Frost St in Williamsburg, about a 10-minute walk from McCarren Park. If you live in Greenpoint and want a coach and a floor to yourself, we're close.",
      image: { src: "/images/service-greenpoint.webp", alt: "Coach Izzy training a client one-on-one at The Workout Plant", width: 960, height: 720 },
      blocks: [
        {
          heading: "Getting here from Greenpoint",
          list: [
            "On foot: about 10 minutes from McCarren Park and about 15 from the Nassau Av G station",
            "By subway: take the G from Nassau Av one stop to Metropolitan Av, then walk 10 to 13 minutes",
            "From the L: Graham Av is about 6 minutes away, Lorimer St about 10",
          ],
          directions: true,
        },
        {
          heading: "What training here is like",
          paragraphs: [
            "Sessions are private and last 60 minutes. The floor is reserved for one client at a time, so the hour is spent training, with no waiting for equipment.",
            "Your trainer plans each session around your goals and any injuries or limitations you've told us about. Nutrition coaching is included. Between visits you can message your coach and track your results in The Workout Plant App.",
          ],
        },
        { heading: "Trainers and prices", paragraphs: ["Three trainers, each working one-on-one. Sessions are 60 minutes, with no contracts."], tiers: inPerson(site) },
        ...(virtual ? [{ heading: "Can't make it to Frost St?", paragraphs: ["Coach Izzy also trains clients live over video, with the same one-on-one coaching and nutrition guidance."], tiers: [virtual] }] : []),
      ],
      faqs: [
        { question: "Is The Workout Plant in Greenpoint?", answer: "We're in Williamsburg, at 139 Frost St, about a 10-minute walk from McCarren Park and about 15 minutes from the Nassau Av G station." },
        { question: "How do I get there from Greenpoint by subway?", answer: "Take the G from Nassau Av one stop to Metropolitan Av (two stops from Greenpoint Av), then walk 10 to 13 minutes to 139 Frost St." },
        { question: "How much is a session?", answer: priceRange(site) ? `In-person sessions cost ${priceRange(site)} for 60 minutes, depending on the trainer. There are no contracts.` : PRICING_LINK },
        { question: "Can I talk to someone before I book?", answer: "Yes. Request a free consultation and Coach Izzy will reply personally to answer your questions." },
      ],
      links: [
        { label: "What a personal trainer costs in Brooklyn", to: "/post/personal-trainer-cost-brooklyn" },
        { label: "How the plan works", to: "/the-plan" },
        { label: "Meet the trainers", to: "/trainers" },
        { label: "Our private gym", to: "/private-gym-williamsburg" },
        { label: "Near East Williamsburg", to: "/personal-training-east-williamsburg" },
        { label: "Client reviews", to: "/reviews" },
      ],
    };
  },

  eastWilliamsburg: (site) => {
    const dev = tierById(site, "dev");
    return {
      path: "/personal-training-east-williamsburg",
      title: "Personal Trainer near East Williamsburg | The Workout Plant",
      description: "Private 1-on-1 personal training near East Williamsburg at 139 Frost St, a 6-minute walk from Graham Av (L). Three trainers, 60-minute sessions, no contracts.",
      serviceType: "Personal training",
      h1: "Personal Training near East Williamsburg, Brooklyn",
      intro: "The Workout Plant is a private 1-on-1 training studio at 139 Frost St, about a 6-minute walk from the Graham Av L stop. If you live or work in East Williamsburg, your trainer and an empty floor are a short walk away.",
      image: { src: "/images/service-east-williamsburg.webp", alt: "A trainer guiding a client through a floor exercise at The Workout Plant", width: 960, height: 720 },
      blocks: [
        {
          heading: "Getting here from East Williamsburg",
          list: [
            "From Graham Av (L): about 6 minutes on foot",
            "From Grand St (L): about 13 minutes on foot, or one stop on the L to Graham Av",
            "From Montrose Av (L): about 19 minutes on foot, or two stops on the L to Graham Av",
            "From Cooper Park: about 13 minutes on foot",
          ],
          directions: true,
        },
        {
          heading: "Your first session",
          paragraphs: [
            "Once you book, your trainer sends an onboarding questionnaire and asks about your goals and any injuries or limitations. The first session is a full 60 minutes and starts from what you've told us.",
            "Many clients start with no gym experience, and many arrive with a knee, back or shoulder that has been bothering them. Your trainer plans around it. We're trainers, not doctors, so for a new or serious injury, see your doctor or physical therapist first.",
          ],
        },
        {
          heading: "Why people choose a private studio",
          points: [
            { title: "The floor is yours", text: "It's reserved for one client at a time, so nobody is watching and you never wait for equipment." },
            { title: "A plan made for you", text: "Each session is planned around your goals, and nutrition coaching is included." },
            { title: "Help between sessions", text: "Message your coach and track your results in The Workout Plant App." },
          ],
        },
        {
          heading: "Trainers and prices",
          paragraphs: [`Three trainers, each working one-on-one. Sessions are 60 minutes, with no contracts.${dev ? ` Sessions start at $${dev.price} with Jr. Trainer Dev.` : ""}`],
          tiers: inPerson(site),
        },
        { heading: "What to bring", list: BRING },
      ],
      faqs: [
        { question: "Is The Workout Plant in East Williamsburg?", answer: "Our address is 139 Frost St, Williamsburg, Brooklyn, NY 11211. That's about a 6-minute walk from the Graham Av L stop and about 13 minutes from Grand St." },
        { question: "Which subway stop is closest?", answer: "Graham Av on the L, about 6 minutes away on foot. Lorimer St (L) is about 10 minutes and Metropolitan Av (G) is 10 to 13." },
        { question: "How much is a session?", answer: priceRange(site) ? `In-person sessions cost ${priceRange(site)} for 60 minutes, depending on the trainer. There are no contracts.` : PRICING_LINK },
        { question: "Do I need experience?", answer: "No. Many clients start with no gym experience. Your trainer teaches each movement from the beginning and builds at your pace." },
        { question: "Can I talk to someone before I book?", answer: "Yes. Request a free consultation and Coach Izzy will reply personally to answer your questions." },
      ],
      links: [
        { label: "Gyms in Williamsburg: which type fits you", to: "/post/gyms-in-williamsburg-brooklyn" },
        { label: "What a personal trainer costs in Brooklyn", to: "/post/personal-trainer-cost-brooklyn" },
        { label: "Meet the trainers", to: "/trainers" },
        { label: "Our private gym", to: "/private-gym-williamsburg" },
        { label: "Near Greenpoint", to: "/personal-training-greenpoint" },
        { label: "Client reviews", to: "/reviews" },
      ],
    };
  },

  brooklyn: (site) => {
    const virtual = tierById(site, "virtual");
    const { rating, reviewCount } = site.studioInfo;
    return {
      path: "/personal-training-brooklyn",
      title: "Personal Trainer in Brooklyn, NY | The Workout Plant",
      description: "Private 1-on-1 personal training in Brooklyn with three coaches at 139 Frost St, Williamsburg. Strength training, kickboxing, Pilates and nutrition coaching.",
      serviceType: "Personal training",
      h1: "Private Personal Training in Brooklyn",
      intro: `The Workout Plant is a private training studio in Williamsburg with three coaches and one client on the floor at a time. Clients rate us ${rating} on Google across ${reviewCount} reviews.`,
      image: { src: "/images/service-brooklyn.webp", alt: "Coach Izzy spotting a client on the leg press at The Workout Plant in Brooklyn", width: 960, height: 720 },
      blocks: [
        {
          heading: "Three trainers, one plan",
          paragraphs: ["Head Coach Izzy Jacobus created the plan all three trainers follow, so the approach is the same whoever you book: progressive strength training, evidence-based nutrition and habits you can keep."],
          points: [
            { title: "Izzy Jacobus", text: "Advanced strength training, specific athletic or physique goals, and more complex training needs. His specialty is kickboxing." },
            { title: "Analine Ignacio", text: "Strength and conditioning, and fat-loss guidance from someone who has been through it herself. Her specialty is HIIT mat Pilates." },
            { title: "Dev Buchanan", text: "Strength and conditioning with a supportive approach to building confidence and consistency. Her specialty is Inferno Pilates." },
          ],
        },
        { heading: "What a session costs", paragraphs: ["Every session is private and 60 minutes long. No contracts."], tiers: site.pricingTiers.filter((tier) => tier.price > 0) },
        {
          heading: "What's included",
          list: [
            "Nutrition and health coaching. Plant-based eating is our specialty, and every way of eating is supported",
            "The Workout Plant App: results tracking, a recipe guide, and home and vacation workouts",
            "Direct messaging with your coach between sessions",
          ],
        },
        {
          heading: "Where in Brooklyn we are",
          paragraphs: [
            `139 Frost St, Williamsburg, Brooklyn, NY 11211. ${WALK} The Metropolitan Av G stop is 10 to 13 minutes away.`,
            ...(virtual ? ["If you live elsewhere in Brooklyn, Coach Izzy also runs live one-on-one sessions over video."] : []),
          ],
          directions: true,
        },
      ],
      faqs: [
        { question: "How much does a personal trainer cost in Brooklyn?", answer: priceRange(site) ? `At The Workout Plant, in-person sessions cost ${priceRange(site)} for 60 minutes, depending on the trainer.${virtual ? ` Virtual sessions with Coach Izzy are $${virtual.price}.` : ""} There are no contracts.` : PRICING_LINK },
        { question: "How often should I train?", answer: "We recommend most clients train two to three times per week, depending on their goals." },
        { question: "Which trainer should I choose?", answer: "Izzy for advanced strength training and kickboxing, Analine for strength and conditioning with fat-loss guidance and HIIT mat Pilates, Dev for strength and conditioning with a supportive approach and Inferno Pilates. All sessions are private and 60 minutes." },
        { question: "Is nutrition coaching included?", answer: "Yes. Nutrition and health coaching is part of training here. We specialize in plant-based nutrition and support every dietary approach." },
      ],
      links: [
        { label: "What a personal trainer costs in Brooklyn", to: "/post/personal-trainer-cost-brooklyn" },
        { label: "Personal trainer vs. gym membership", to: "/post/personal-trainer-vs-gym-membership" },
        { label: "How the plan works", to: "/the-plan" },
        { label: "1-on-1 kickboxing", to: "/kickboxing-williamsburg" },
        { label: "Near Greenpoint", to: "/personal-training-greenpoint" },
        { label: "Near East Williamsburg", to: "/personal-training-east-williamsburg" },
        { label: "Client reviews", to: "/reviews" },
      ],
    };
  },
};

export const servicePage = (key: ServicePageKey, site: SiteContent) => pages[key](site);

export const SERVICE_NAV = [
  { label: "1-on-1 Kickboxing", to: "/kickboxing-williamsburg", summary: "Pads, heavy bag and technique with Head Coach Izzy." },
  { label: "Private Gym", to: "/private-gym-williamsburg", summary: "The training floor is reserved for one client at a time." },
  { label: "Personal Training near Greenpoint", to: "/personal-training-greenpoint", summary: "About a 10-minute walk from McCarren Park." },
  { label: "Personal Training in Brooklyn", to: "/personal-training-brooklyn", summary: "Three trainers, their prices and what is included." },
] as const;
