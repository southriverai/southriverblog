import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPost, unescapeLatex } from "./render.mjs";

test("undoes the escaping Google Docs adds to formulas", () => {
  assert.equal(unescapeLatex("X\\_{c} \\= \\\\frac{1}{2} \\[0,1\\]"), "X_{c} = \\frac{1}{2} [0,1]");
  assert.equal(unescapeLatex("a \\\\\\\\ b"), "a \\\\ b");
});
test("renders formulas and takes the title out of the body", () => {
  const post = renderPost("# Title\n\nClimb $V\\_{c}$ here.\n\n$$\nx \\= 1\n$$\n");
  assert.equal(post.title, "Title");
  assert.match(post.html, /katex-display/);
  assert.doesNotMatch(post.html, /<h1|@@MATH|\$/);
});
test("a broken formula fails the build", () => {
  assert.throws(() => renderPost("# T\n\n$$\n\\\\frac{1\n$$\n"));
});
test("image paths work from any page", () => {
  assert.match(renderPost("# T\n\n![a][i]\n\n[i]: images/x/1.png").html, /src="\/images\/x\/1\.png"/);
});
