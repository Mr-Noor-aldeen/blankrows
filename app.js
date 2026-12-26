(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    'name,city,,note',
    'Ana,Lisbon,,x',
    ',,,',
    'Ben,Berlin,,',
    '   ,   ,,   ',
    'Cara,Milan,,y'
  ].join('\n');

  var state = { rows: null, output: null, fileName: 'data.csv' };

  function toCSV(rows) {
    return '\uFEFF' + rows.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n') + '\r\n';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function options() {
    var key = $('key-column').value;
    return {
      dropColumns: $('drop-columns').checked,
      whitespaceIsBlank: $('whitespace-blank').checked,
      keyColumn: key === 'none' ? null : Number(key)
    };
  }

  function buildControls() {
    var head = BLANKROWS.headerNames(state.rows);
    var select = $('key-column');
    select.innerHTML = '';
    var none = document.createElement('option');
    none.value = 'none';
    none.textContent = 'no key column, drop fully blank rows';
    select.appendChild(none);
    head.forEach(function (name, index) {
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = 'drop rows with no ' + name;
      select.appendChild(option);
    });
    select.value = 'none';
  }

  function load(text, name) {
    var rows = BLANKROWS.parseCsv(text);
    if (!rows.length) { alert('That file is empty.'); return; }
    state.rows = rows;
    if (name) state.fileName = name;
    buildControls();
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (!state.rows) return;
    var out = BLANKROWS.removeBlank(state.rows, options());

    var blankRows = Math.max(0, state.rows.length - 1);
    var blankCols = state.rows[0] ? state.rows[0].length : 0;
    var summary = 'Kept <span class="count">' + out.keptRows + '</span> of <span class="count">' +
      blankRows + '</span> ' + (blankRows === 1 ? 'row' : 'rows') + ' and <span class="count">' + out.keptColumns +
      '</span> of <span class="count">' + blankCols + '</span> ' + (blankCols === 1 ? 'column' : 'columns') + '.';
    if (out.removedColumns.length) {
      summary += ' Removed the empty column' + (out.removedColumns.length === 1 ? '' : 's') + ': ' +
        out.removedColumns.map(escapeHtml).join(', ') + '.';
    }
    if (out.removedRows.length) {
      summary += ' Removed rows ' + out.removedRows.map(function (item) { return item.row; }).join(', ') + '.';
    }
    if (!out.removedRows.length && !out.removedColumns.length) {
      summary += ' Nothing to remove.';
    }
    $('summary').innerHTML = summary;

    var rows = out.rows;
    var html = '<tr>' + (rows[0] || []).map(function (name) { return '<th>' + escapeHtml(name) + '</th>'; }).join('') + '</tr>';
    var limit = Math.min(rows.length, 10);
    for (var r = 1; r < limit; r++) {
      html += '<tr>' + rows[r].map(function (cell) { return '<td class="mono">' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('more').textContent = rows.length > limit ? 'Showing the first ' + (limit - 1) + ' rows. The download has all of them.' : '';
    state.output = toCSV(rows);
    $('download').disabled = false;
  }

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = BLANKROWS.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      var file = e.dataTransfer.files[0];
      readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    var file = this.files[0];
    readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
  });
  $('sample').addEventListener('click', function () { load(SAMPLE, 'sample-messy.csv'); });
  $('paste-toggle').addEventListener('click', function () { $('paste-wrap').classList.toggle('hidden'); });
  $('paste-go').addEventListener('click', function () {
    if (!$('paste').value.trim()) return;
    load($('paste').value, 'pasted.csv');
  });

  ['key-column', 'drop-columns', 'whitespace-blank'].forEach(function (id) {
    $(id).addEventListener('change', function () { if (state.rows) render(); });
  });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.(csv|txt)$/i, '') + '-no-blanks.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.rows = null;
    state.output = null;
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    $('paste').value = '';
    $('file').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
