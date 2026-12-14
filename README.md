# top10-sprint-1214

![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rayarvan77/top10-sprint-1214/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rayarvan77/top10-sprint-1214/reward.svg)

Entry for the [make.fun](https://make.fun) bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

`main.ts` (plain JavaScript, run by Node 22) reads the lowercase ASCII
text in the single file under `/input` and writes the ten most frequent
words to the matching file under `/output`, one `<word> <count>` per
line, ordered by count descending and then lexicographically ascending.
With fewer than ten distinct words it writes all of them.

## How it works

- The file is scanned once as raw bytes; a word is a maximal run of
  `a` to `z`, everything else is a separator.
- Counts live in a custom open-addressing hash table built on typed
  arrays.  A slot stores the offset and length of the word's first
  occurrence in the original buffer, so repeat occurrences allocate no
  strings at all.
- Equality is always confirmed byte for byte against the stored
  occurrence, so two different words can never be merged by a hash
  collision, and words like `constructor` need no special casing.
- The table doubles and rehashes if the distinct-word count ever passes
  70% of its capacity.
- The best ten slots are selected by comparing candidate bytes in place
  against the current tenth word, so tie-breaking never materialises
  strings for the thousands of words below the cut; only the final ten
  are converted to text.

## Checking it

All public examples from the bounty kit (brief sample, edge cases, the
fewer-than-ten case, and the 1.37 MB practice text) reproduce the
reference output exactly.

Node standard library only, no network, deterministic.
