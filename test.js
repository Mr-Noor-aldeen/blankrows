/* Run with: node test.js */
const assert = require('assert');
const B = require('./core.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok   ' + name);
  } catch (err) {
    console.error('FAIL ' + name);
    console.error('     ' + err.message);
    process.exitCode = 1;
  }
}

const MESSY = [
  ['name', 'city', '', 'note'],
  ['Ana', 'Lisbon', '', 'x'],
  ['', '', '', ''],
  ['Ben', 'Berlin', '', ''],
  ['   ', '   ', '', '   '],
  ['Cara', 'Milan', '', 'y']
];

test('drops a row where every cell is blank', () => {
  const out = B.removeBlank(MESSY);
  assert.deepStrictEqual(out.rows.map((row) => row[0]), ['name', 'Ana', 'Ben', 'Cara']);
});

test('drops a row that is only spaces', () => {
  const out = B.removeBlank(MESSY);
  assert.strictEqual(out.rows.length, 4);
});

test('drops the column that is empty all the way down', () => {
  const out = B.removeBlank(MESSY);
  assert.deepStrictEqual(out.rows[0], ['name', 'city', 'note']);
  assert.deepStrictEqual(out.removedColumns, ['column 3']);
});

test('keeps a row that has one value and blanks elsewhere', () => {
  const out = B.removeBlank(MESSY);
  const ben = out.rows.find((row) => row[0] === 'Ben');
  assert.deepStrictEqual(ben, ['Ben', 'Berlin', '']);
});

test('counts what it kept', () => {
  const out = B.removeBlank(MESSY);
  assert.strictEqual(out.keptRows, 3);
  assert.strictEqual(out.keptColumns, 3);
});

test('records the row numbers of the rows it removed', () => {
  const out = B.removeBlank(MESSY);
  assert.deepStrictEqual(out.removedRows.map((item) => item.row), [3, 5]);
});

test('columns can be left alone', () => {
  const out = B.removeBlank(MESSY, { dropColumns: false });
  assert.strictEqual(out.rows[0].length, 4);
  assert.deepStrictEqual(out.removedColumns, []);
});

test('a column with a header but no data is still dropped', () => {
  const rows = [['a', 'b'], ['1', ''], ['2', '']];
  const out = B.removeBlank(rows);
  assert.deepStrictEqual(out.rows[0], ['a']);
});

test('whitespace can count as real content when asked', () => {
  const rows = [['a'], ['   ']];
  const strict = B.removeBlank(rows, { whitespaceIsBlank: false });
  assert.strictEqual(strict.rows.length, 2);
  const loose = B.removeBlank(rows, {});
  assert.strictEqual(loose.rows.length, 1);
});

test('a key column can decide instead of the whole row', () => {
  const rows = [
    ['email', 'note'],
    ['a@example.com', ''],
    ['', 'called on Monday'],
    ['b@example.com', 'paid']
  ];
  const out = B.removeBlank(rows, { keyColumn: 0 });
  assert.deepStrictEqual(out.rows.map((row) => row[0]), ['email', 'a@example.com', 'b@example.com']);
  assert.strictEqual(out.removedRows.length, 1);
});

test('the key column check does not drop the other columns', () => {
  const rows = [['email', 'note'], ['', 'x'], ['a@example.com', 'y']];
  const out = B.removeBlank(rows, { keyColumn: 0 });
  assert.deepStrictEqual(out.rows[1], ['a@example.com', 'y']);
});

test('a file with no blank rows or columns comes back unchanged', () => {
  const rows = [['a', 'b'], ['1', '2'], ['3', '4']];
  const out = B.removeBlank(rows);
  assert.deepStrictEqual(out.rows, rows);
  assert.strictEqual(out.removedRows.length, 0);
  assert.strictEqual(out.removedColumns.length, 0);
});

test('an empty file returns nothing rather than throwing', () => {
  const out = B.removeBlank([]);
  assert.deepStrictEqual(out.rows, []);
});

test('the header row is never treated as a blank row', () => {
  const rows = [['', ''], ['1', '2']];
  const out = B.removeBlank(rows);
  assert.strictEqual(out.rows.length, 2);
});

test('the input rows are not modified', () => {
  const copy = JSON.parse(JSON.stringify(MESSY));
  B.removeBlank(MESSY);
  assert.deepStrictEqual(MESSY, copy);
});

test('a blank row at the end is dropped', () => {
  const rows = [['a'], ['1'], ['']];
  const out = B.removeBlank(rows);
  assert.deepStrictEqual(out.rows, [['a'], ['1']]);
});

test('CSV quoting survives a round trip', () => {
  const rows = B.parseCsv('a,b\n"x, y","said ""hi"""\n');
  assert.deepStrictEqual(rows, [['a', 'b'], ['x, y', 'said "hi"']]);
  assert.strictEqual(B.toCsv(rows), 'a,b\n"x, y","said ""hi"""');
});

test('semicolon files are detected', () => {
  assert.deepStrictEqual(B.parseCsv('a;b\n1;2\n'), [['a', 'b'], ['1', '2']]);
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = B.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = B.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
