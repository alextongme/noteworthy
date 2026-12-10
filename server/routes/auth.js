const express = require("express");
const router = express.Router();
const { register, login, session, logout, guest } = require("../controllers/auth");
const { userAuth } = require("../middlewares/auth");
const { userValidation, loginValidation } = require("../validators/auth");
const { validationMiddleware } = require("../middlewares/validations");
const { createLoginLimit } = require("../middlewares/loginLimit");

require("../middlewares/passport");

router.post("/register", userValidation, validationMiddleware, register);
router.post("/login", createLoginLimit(), loginValidation, validationMiddleware, login);
router.post("/logout", logout);
router.post("/guest", guest);
router.get("/session", userAuth, session);

module.exports = router;
