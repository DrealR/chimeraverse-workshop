# Help with one rule

A useful report can be three lines. What did you try? What did you expect? What happened instead? Use made-up examples, and keep names, private messages, keys and full machine logs out of public reports.

## Playing the game

[Try the fight](https://reemifai.org/fight) and [report a moment that felt wrong](https://github.com/DrealR/chimeraverse-workshop/issues/new?template=playtest.yml). Tell us which controls you used and whether you can repeat it. You can send feedback without installing anything.

## Working on a kit

1. Pick a kit in the [workshop](README.md). Open its `START.md` for the question, editable file and a past failure.
2. From that kit’s directory run `node check.mjs` before editing. Use Node 24 or newer. The optional `node check.mjs --rattle` also needs `rustc`.
3. Reproduce the smallest example you can. A useful example is enough for [an issue](https://github.com/DrealR/chimeraverse-workshop/issues/new?template=kit.yml).
4. For a fix, fork the repository, make a branch and change the file named in `START.md`. Write your example, before and after results and any limits in the kit’s `RESULT.md`.
5. Run `node check.mjs --work` from that folder. Submit a pull request with those two files. If you need to change a test or a rule table, explain the case in an issue first.

For example, one 80 kg player can split into two 40 kg halves. Join the two halves and you should get 80 kg again. Try to attach an old half to the reunited player. The expected result is a refusal, with the player still at 80 kg. What happens after a second split?

## How review works

Review changes as text before running them. Use a fresh checkout and apply the proposed changes to the editable files. The checker runs code on your machine. A matching inventory only tells you that the listed bytes match.

For a clean checkout, `node verify.mjs` runs all nine kits in sequence. It checks the original inventory, so use the kit’s `--work` command while editing. The optional Rust check compares rule implementations on a bounded input set. Other inputs and the complete game still need playtesting.

Contributions to the workshop use the [MIT license](LICENSE). Submit only work you can share under those terms.
