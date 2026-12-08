(function () {
  const E = window.MD_ENGINE, X = window.MD_UI;
  function fit() {
    const s = Math.min(innerWidth / 1600, innerHeight / 900);
    const st = document.getElementById('stage');
    st.style.transform = 'scale(' + s + ')';
    st.style.left = (innerWidth - 1600 * s) / 2 + 'px';
    st.style.top = (innerHeight - 900 * s) / 2 + 'px';
  }
  addEventListener('resize', fit);
  E.Store.init();
  X.bind();
  window.MD_PRESENTER.init();
  X.followStage();
  fit();
  X.render();
})();
