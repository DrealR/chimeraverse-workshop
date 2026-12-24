# Talk to Chimera

Try saying the same thing three ways. Does the character try a useful action first? Catch any phrase that can share without a fresh choice.

## What went wrong before

A player said no to sharing. The first version still saved a private wish.

## Try it locally

Use Node 24 or newer. Start inside this kit’s folder. The tests run offline with no package install.

```sh
node check.mjs
```

The checker verifies the file list and compares the tests and saved rule tables with their expected results. With rustc installed, you can also run `node check.mjs --rattle` to check the rule bodies on every pair of byte inputs. These checks cover a bounded set of inputs.

## Send a finding

Open an issue with the smallest example you can repeat. Use invented names and leave personal information out. If you have a fix, change [`app/shell/wishes/conversation.mjs`](app/shell/wishes/conversation.mjs) and [RESULT.md](RESULT.md), then run `node check.mjs --work`. Keep the supplied tests, tools and tables intact.

Only run a copy you trust or changes you have reviewed. The checks run code on your machine. Nothing is posted for you.
