# Chimeraverse Workshop

**[Play Chimeraverse](https://reemifai.org/chimeraverse)** · [Follow the build](LIVE.md) · [Report a problem](https://github.com/DrealR/chimeraverse-workshop/issues/new?template=playtest.yml)

A player splits into two 40 kg halves. They reunite. Can an old half sneak back in and turn an 80 kg player into a 120 kg player?

That bug was real. The [Pair kit](kits/pair/START.md) shows how we caught it. This workshop opens nine small parts of Chimeraverse so you can try a rule, find a case we missed or send a fix.

**[Play Fight above Spark City](https://reemifai.org/fight)** · **[Give playtest feedback](https://github.com/DrealR/chimeraverse-workshop/issues/new?template=playtest.yml)** · **[Report a kit problem](https://github.com/DrealR/chimeraverse-workshop/issues/new?template=kit.yml)**

The browser game has bright, fast-moving effects. You can try every kit below without opening the game.

## Build your own universe

Tell your AI agent: **"Read [AGENTS.md](AGENTS.md) and help me build my universe."** You start with one slime that splits, joins and never loses a drop. Make it a game, a room, a song or a joke. Every version is kept, so anything can be taken back.

## Try one in a minute

Download [Pair](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/pair.zip), unzip it and open a terminal in the folder containing `check.mjs`. With Node 24 or newer, run

```sh
node check.mjs
```

Look for `"tests":6` and `"pairs":65536`. Open [the test that caught the old half](kits/pair/pair/family.test.mjs) and try a second split. All the checks run locally without a package install.

## Pick a question

| Kit | What can you make go wrong? | Tests | Download |
| --- | --- | ---: | --- |
| [Pair](kits/pair/START.md) | Can one half be counted twice, or two players join just because they chose the same name? | 6 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/pair.zip) |
| [Wishes](kits/wishes/START.md) | Three volunteers want two seats. Can an old approval steal a seat? | 22 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/wishes.zip) |
| [Words](kits/words/START.md) | Can a question be mistaken for permission to share? | 41 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/words.zip) |
| [Places](kits/places/START.md) | When a bridge reopens, does the light lead to the right place? | 8 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/places.zip) |
| [Lens](kits/lens/START.md) | Can you follow one star after a second star takes its old position? | 4 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/lens.zip) |
| [Welcome](kits/welcome/START.md) | Can a missing answer count as a yes? | 2 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/welcome.zip) |
| [Focus](kits/focus/START.md) | Can you make two circles overlap when the space gets crowded? | 4 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/focus.zip) |
| [Body](kits/body/START.md) | After a shape splits and returns, does every point keep its identity and colour? | 6 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/body.zip) |
| [Fit](kits/fit/START.md) | Which fractional dimensions make a virtual mount stop fitting? | 3 | [ZIP](https://github.com/DrealR/chimeraverse-workshop/releases/download/v0.1.0/fit.zip) |

## Run the whole workshop

[Download the repository](https://github.com/DrealR/chimeraverse-workshop/archive/refs/heads/main.zip), extract it, then run this command in the top folder.

```sh
node verify.mjs
```

The nine kits run 96 tests and compare 24 rules over 65,536 byte pairs each. With Rust installed, `node verify.mjs --rattle` checks the rule bodies as well. The results cover those inputs. They do not prove every possible game state works.

The [release](https://github.com/DrealR/chimeraverse-workshop/releases/tag/v0.1.0) includes a checksum list for the nine standalone downloads. Each kit includes its source, tests, rule table, a blank result form and the [MIT license](LICENSE). This repository covers these nine parts of the game.

## Help us improve it

Start with a repeatable example. Tell us what you tried, what happened and what you expected. Use invented names and leave private details out of public reports. [How to contribute](CONTRIBUTING.md) explains how to check an edit and send a pull request.
