import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPost, unescapeLatex } from "./render.mjs";

test("undoes the markdown escaping in formulas", () => {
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
test("the admin's version is the same page, and knows where each paragraph is in the source", () => {
  const source = "# T\n\nOne $a\\_b$ two.\n\n$$\nx \\= 1\n$$\n\n- a\n- b\n\n<div>\n\nInside.\n\n</div>\n\n| a |\n|---|\n| b |\n\n![a][i]\n\n[i]: images/x/1.png";
  const plain = renderPost(source);
  const edit = renderPost(source, { edit: true });
  assert.equal(edit.html.replace(/ data-block="\d+"/g, ""), plain.html);
  assert.deepEqual(
    edit.blocks.map(({ start, end }) => source.slice(start, end)),
    ["One $a\\_b$ two.", "$$\nx \\= 1\n$$", "- a\n- b", "Inside.", "| a |\n|---|\n| b |", "![a][i]"],
  );
});
test("the admin shows a broken formula instead of failing", () => {
  assert.equal(renderPost("# T\n\n$\\\\frac{1$\n", { edit: true }).errors.length, 1);
});
