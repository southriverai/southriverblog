import assert from "node:assert/strict";
import { test } from "node:test";
import { homePage, postPage, topicsOf, writingPage } from "./page.mjs";

const post = (slug, day, title = slug) => ({ slug, title, html: "<p>Hi</p>", teaser: "Hi", created_at: `2026-03-${day}T00:00:00Z`, updated_at: `2026-03-${day}T00:00:00Z` });
const posts = [post("a-new-post", 20, "Lift & sink"), post("the-desk", 15), post("ccc-wings-are-dumb", 10)];

test("a post without a topic or print of its own still gets a page", () => {
  const html = postPage(posts[0], { older: posts[1] });
  assert.match(html, /<h1>Lift &amp; sink<\/h1>/);
  assert.match(html, /data-seed="a-new-post" data-pick=""/);
  assert.match(html, /href="\/posts\/the-desk" data-turn="older"/);
  assert.doesNotMatch(html, /undefined|data-turn="newer"/);
});
test("a topic page shows only its own posts", () => {
  assert.deepEqual(topicsOf(posts), [["fiction", 1], ["paragliding", 1]]);
  const html = writingPage(posts, "fiction");
  assert.match(html, /\/posts\/the-desk/);
  assert.doesNotMatch(html, /\/posts\/ccc-wings-are-dumb/);
});
test("the home page opens with the newest post and lists the others", () => {
  const html = homePage(posts);
  assert.match(html, /class="latest" href="\/posts\/a-new-post"/);
  assert.match(html, /all 3</);
  assert.doesNotMatch(html, /undefined/);
});
