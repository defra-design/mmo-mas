// The Summarise consultation mockup. The bar at the top shows one state at a
// time, kept in the hash (e.g. #to-do) so a state can be linked to.
(function () {
  var bar = document.getElementById('scenarios');

  function show() {
    var state = bar.querySelector('input[name="scenario"]:checked').value;
    document.querySelectorAll('[data-state]').forEach(function (block) {
      block.hidden = block.getAttribute('data-state') !== state;
    });
    history.replaceState(null, '', '#' + state);
  }
  function fromHash() {
    var radio = bar.querySelector('input[value="' + location.hash.slice(1).split('/')[0] + '"]');
    if (radio) radio.checked = true;
    show();
  }
  bar.addEventListener('change', show);
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
