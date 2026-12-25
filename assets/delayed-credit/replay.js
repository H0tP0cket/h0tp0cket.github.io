// Saved test scores only. Each row fixes the first module, each column the subsequent five.
(() => {
  const root = document.getElementById('credit-replay');
  const examples = JSON.parse(root.querySelector('script').textContent);
  const letters = 'ABCDEF';
  const grid = root.querySelector('.r-grid');
  const info = root.querySelector('output');
  const choices = root.querySelectorAll('.r-controls button');
  const passed = score => score === 5.68559;
  function showProject(index) {
    const scores = examples[index];
    choices.forEach((button, k) => button.setAttribute('aria-pressed', k === index));
    grid.replaceChildren();
    function label(t, name = '') {
      const el = document.createElement('span');
      el.className = name;
      el.textContent = t;
      grid.append(el);
    }
    label('LATER CODE', 'r-label');
    label('FIRST', 'r-first');
    for (const c of letters) label(c);
    function select(i, j) {
      const score = scores[i][j];
      const key = i * 6 + j;
      grid.querySelectorAll('button').forEach((cell, k) => cell.setAttribute('aria-pressed', k === key));
      const first = letters[i], later = letters[j];
      const same = i === j;
      const count = scores[i].filter(passed).length;
      info.querySelector('span').textContent = same ? 'Original run ' + first : 'First ' + first + ' + later ' + later;
      info.querySelector('b').textContent = passed(score) ? 'All six passed' : 'Project failed';
      info.querySelector('small').textContent = 'Test score of ' + score.toFixed(2) + ' out of 5.69, including partial credit.';
      root.querySelector('.r-count').textContent = 'Start ' + first + ' passed with ' + count + ' of 6 endings.';
    }
    scores.forEach((row, i) => {
      label(letters[i]);
      row.forEach((score, j) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = (i === j ? 'r-own ' : '') + (passed(score) ? 'r-pass' : '');
        cell.textContent = passed(score) ? '✓' : '×';
        cell.setAttribute('aria-label', 'First ' + letters[i] + ', later ' + letters[j] + (passed(score) ? ', all six passed' : ', project failed'));
        cell.addEventListener('click', () => select(i, j));
        grid.append(cell);
      });
    });
    select(0, 1);
  }
  choices.forEach((button, k) => button.addEventListener('click', () => showProject(k)));
  showProject(0);
  root.hidden = false;
})();
