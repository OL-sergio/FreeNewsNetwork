function renderLogin(req, res) {
  res.render('authentication/login.ejs');
}

module.exports = {
  renderLogin,
};
