# Walk to a wish

Compare a nearly finished bridge with one its maker has checked. Try two broken places in a room, reopen one and tap a light after moving the view.

## What went wrong before

Trying a repair once used to close the crack even before the maker said it worked.

## Try it locally

Use Node 24 or newer. Start inside this kit’s folder. The tests run offline with no package install.

```sh
node check.mjs
```

The checker verifies the file list and compares the tests and saved rule tables with their expected results. With rustc installed, you can also run `node check.mjs --rattle` to check the rule bodies on every pair of byte inputs. These checks cover a bounded set of inputs.

## Send a finding

Open an issue with the smallest example you can repeat. Use invented names and leave personal information out. If you have a fix, change [`app/shell/wishes/landmark.mjs`](app/shell/wishes/landmark.mjs) and [RESULT.md](RESULT.md), then run `node check.mjs --work`. Keep the supplied tests, tools and tables intact.

Only run a copy you trust or changes you have reviewed. The checks run code on your machine. Nothing is posted for you.
