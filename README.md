# Remove blank rows and empty columns

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

An export that ends with forty blank rows, or a column with a header and nothing under it. Blank rows make a count wrong and a filter confusing; an empty column makes a join fail for no visible reason.

https://mr-noor-aldeen.github.io/blankrows/

## What it does

- Drops the rows where every cell is blank.
- Drops the columns where every data row is blank, header or not, and names the ones it removed.
- Counts what it kept, and lists the row numbers it removed.
- Optionally drops rows by a key column instead: with `email` chosen, a row with a note and no email goes, because it is not a record.
- A cell holding only spaces counts as blank, unless you turn that off.
- The header row is never treated as data, and the file you loaded is never modified in place.

## What it does not do

It does not trim spaces inside a cell, collapse double spaces or fix invisible characters. Those are a separate job, and doing them here would quietly change values you did not ask to change.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Twenty checks: a fully blank row, a row of spaces, an empty column, a row with one value kept, the kept counts, the removed row numbers, columns left alone, a header with no data, whitespace counting as content on request, the key-column rule, the key rule keeping the other columns, a clean file unchanged, an empty file, the header never dropped, the input untouched, a trailing blank row, CSV quoting, and semicolon files.
