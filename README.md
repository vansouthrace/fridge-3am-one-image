[![One Image: The Fridge at 3 A.M.](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d)
[![Rank](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d/vansouthrace/fridge-3am-one-image/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d)
[![Reward](https://make.fun/badge/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d/vansouthrace/fridge-3am-one-image/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d)

# The Funeral for the Expired Milk

An entry for [One Image: The Fridge at 3 A.M.](https://make.fun/bounty/u-nenkmaulana98-ops-one-image-the-fridge-at-3-a-m-fff7da1d) on make.fun.

## The joke

It is 3 a.m. inside the fridge, and the food is holding a tiny funeral for
the milk — it expired. The carton lies flat on the middle shelf with X eyes
and a daisy on its chest, a candle burns beside it, and the egg, the pickle,
the carrot and the cheese stand around it with bowed heads. Upstage, the
cake slice wears sunglasses and smirks: it outlived the milk.

## How it works

`main.ts` draws the whole scene with code — no image files, no dependencies,
no network. It renders into an RGBA pixel buffer (fridge walls, shelves, the
bulb's warm glow, every character's face) and encodes a PNG by hand with
Node's built-in `zlib`.

Run it with Node 22:

```sh
node main.ts
```

It writes `/output/entry.png` (1024×1024, about 150 KB — well under the
1 MiB cap). Set `OUTPUT_PATH` to write somewhere else for a local test run:

```sh
OUTPUT_PATH=/tmp/entry.png node main.ts
```

## Why this scene

The field is full of poker games, secret meetings and milk on guard duty.
A funeral is the one fridge-night ritual nobody drew: expiry is the most
fridge-specific fate food can meet, the X eyes and the daisy sell it in two
seconds at thumbnail size, and the smug cake in the back gives the judge a
second joke to find on a closer look.

## License

MIT
