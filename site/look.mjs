// What each post looks like: its topic, and the print beside it. A post that is not listed here still
// works: it gets a print from the theme's "sky" set, picked by its address, and no topic.
// The prints are the forms in public/riso/main.js, such as kite, cloud, book, robot or mountains.
const look = {
  "a-slightly-more-advanced-model-for-paragliding-atmospherics": { topic: "paragliding", print: "cloud" },
  "ccc-wings-are-dumb": { topic: "paragliding", print: "kite" },
  "lets-talk-about-slop": { topic: "ai", print: "robot" },
  "the-desk": { topic: "fiction", print: "planet" },
  "the-equality-pulse": { topic: "society", print: "wave" },
  "the-insane-engineering-of-paragliding": { topic: "paragliding", print: "gull" },
  "the-speed-to-fly-at-christmas": { topic: "paragliding", print: "snowflake" },
  "the-speed-to-fly-in-2026": { topic: "paragliding", print: "wind" },
  "why-i-canceled-my-economist-subscription-after-20-years-of-reading-weekly": { topic: "society", print: "letter" },
};

export const lookOf = (slug) => look[slug] ?? {};
