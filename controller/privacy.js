function publicPath(req, res) {
  const data = {
    message: "Public ",
  };
  return res.status(200).json(data);
}

function privatePath(req, res) {
  const userData = req.user; // from isAuth mware
  const data = {
    message: "Private",
    data: userData,
  };
  return res.status(200).json(data);
}

const privacyController = {
  publicPath,
  privatePath,
};

export default privacyController;
