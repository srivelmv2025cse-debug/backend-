const express = require("express");
const {
  createUser,
  getAllUsers,
  blockUsers,
  deleteUsers,
} = require("../controllers/userController");
const { auth, authAdmin } = require("../middlewares/auth");
const router = express.Router();

router.post("/createUser", auth, authAdmin, createUser);
router.get("/getAllUsers", auth, authAdmin, getAllUsers);
router.post("/blockUser", auth, authAdmin, blockUsers);
router.delete("/deleteUser", auth, authAdmin, deleteUsers);
module.exports = router;
