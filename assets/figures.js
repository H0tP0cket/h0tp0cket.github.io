for (const plot of document.querySelectorAll('[data-chart]')) {
  const buttons = plot.querySelectorAll('button');
  const views = plot.querySelectorAll('.view');
  function select(index) {
    views.forEach((view, i) => {
      view.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  select([...views].findIndex(view => view.dataset.selected === 'true'));
  plot.querySelector('.switches').hidden = false;
  plot.classList.add('interactive');
}
